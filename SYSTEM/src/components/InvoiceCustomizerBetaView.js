import { publishLive, subscribeLive } from '../store/firebaseService.js';
import { formatShortWarranty, getBetaTemplateElements } from '../utils/betaTemplatesData.js';

// ==========================================================================
// INVOICE CUSTOMIZER (BETA VERSION) - Full-Featured Designer Studio
// ==========================================================================

export function compressImageFile(file, maxWidth = 800, maxHeight = 800, quality = 0.85, maxByteSize = 90 * 1024) {
  return new Promise((resolve) => {
    if (!file) return resolve(null);
    if (file.type === 'image/svg+xml') {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          if (width / height > maxWidth / maxHeight) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const renderCanvas = (targetW, targetH, q) => {
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, targetW);
          canvas.height = Math.max(1, targetH);
          const ctx = canvas.getContext('2d');
          if (!ctx) return null;

          const isPng = file.type === 'image/png' || (file.name && file.name.toLowerCase().endsWith('.png'));
          if (!isPng) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, targetW, targetH);
          }
          ctx.drawImage(img, 0, 0, targetW, targetH);

          let resultUrl;
          if (isPng) {
            try {
              const webp = canvas.toDataURL('image/webp', q);
              if (webp && webp.startsWith('data:image/webp') && webp.length <= maxByteSize) {
                return webp;
              }
            } catch (_) {}
            resultUrl = canvas.toDataURL('image/png');
            if (resultUrl.length > maxByteSize) {
              const bgCanvas = document.createElement('canvas');
              bgCanvas.width = targetW;
              bgCanvas.height = targetH;
              const bgCtx = bgCanvas.getContext('2d');
              if (bgCtx) {
                bgCtx.fillStyle = '#ffffff';
                bgCtx.fillRect(0, 0, targetW, targetH);
                bgCtx.drawImage(canvas, 0, 0);
                const jpg = bgCanvas.toDataURL('image/jpeg', q);
                if (jpg && jpg.length < resultUrl.length) {
                  resultUrl = jpg;
                }
              }
            }
          } else {
            resultUrl = canvas.toDataURL('image/jpeg', q);
          }
          return resultUrl;
        };

        let currW = width;
        let currH = height;
        let currQ = quality;
        let compressedDataUrl = renderCanvas(currW, currH, currQ);

        // Progressive shrinking loop to strictly guarantee file fits under maxByteSize
        let attempts = 0;
        while (compressedDataUrl && compressedDataUrl.length > maxByteSize && attempts < 4) {
          attempts++;
          currW = Math.round(currW * 0.80);
          currH = Math.round(currH * 0.80);
          currQ = Math.max(0.60, currQ - 0.08);
          const smaller = renderCanvas(currW, currH, currQ);
          if (smaller && smaller.length < compressedDataUrl.length) {
            compressedDataUrl = smaller;
          } else {
            break;
          }
        }

        resolve(compressedDataUrl || e.target.result);
      };
      img.onerror = () => resolve(e.target.result);
      img.src = e.target.result;
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

export function getLiveSettings(store) {
  const s = store?.settings || {};
  const bankName = (s.bankName || '').toUpperCase();
  const rawBranch = s.bankBranch ? s.bankBranch.trim().toUpperCase() : '';
  const bankBranchShort = rawBranch.replace(/^-\s*/, '');
  const bankBranch = (!rawBranch || bankName.includes(bankBranchShort)) ? '' : (rawBranch.startsWith('-') ? rawBranch : ` - ${rawBranch}`);
  const bankAcc = s.bankAccountNumber || '';
  const bankHolder = (s.bankAccountName || '').toUpperCase();
  const bankNameFull = `${bankName}${bankBranch}`.trim();
  const bankDetails = [bankHolder, bankAcc, bankNameFull].filter(Boolean).join('\n');
  const bankDetailsMulti = [bankHolder, bankAcc, bankName, bankBranchShort].filter(Boolean).join('\n');
  const bankDetailsFormatted = `Bank      : ${bankNameFull || '-'}\nAccount : ${bankAcc || '-'}\nPayee     : ${bankHolder || '-'}`;

  const compName = (s.companyName || s.compName || 'NINTAVUR CHESS UNION').toUpperCase();
  const regNumOnly = s.regNo || s.companyRegNumber || '';
  const regNo = regNumOnly ? `REG NO : ${regNumOnly}` : '';
  const compAddress = s.address || s.companyAddress || '';
  const compPhone = s.phone || s.companyPhone || '';
  const compEmail = s.email || s.companyEmail || '';
  const rawBranches = s.branches || s.companyBranches || '';
  const compBranches = rawBranches ? (rawBranches.toLowerCase().startsWith('branches:') ? rawBranches : `Branches: ${rawBranches}`) : '';
  const compTagline = s.tagline || s.companyTagline || '';
  const compContact = [compAddress, compPhone ? `Tel / Whatsapp : ${compPhone}` : '', compBranches, compEmail].filter(Boolean).join('\n');

  const defaultTerms = '';
  let terms = defaultTerms;
  const rawTermsArr = (Array.isArray(s.termsList) && s.termsList.length > 0)
    ? s.termsList
    : ((Array.isArray(s.warrantyTerms) && s.warrantyTerms.length > 0) ? s.warrantyTerms : null);

  if (rawTermsArr) {
    const list = rawTermsArr.map(t => {
      const str = typeof t === 'string' ? t.trim() : (t?.text || '').trim();
      const clean = str.replace(/^[•\-\*]\s*/, '').trim();
      return clean ? `• ${clean}` : '';
    }).filter(Boolean);
    if (list.length > 0) terms = list.join('\n');
  }

  return { bankDetails, bankDetailsMulti, bankNameFull, bankAcc, bankHolder, bankDetailsFormatted, compName, regNo, regNumOnly, compAddress, compPhone, compEmail, compBranches, compTagline, compContact, terms };
}

export function generateOfficialA4Html(store, d = {}) {
  const s = store?.settings || {};
  const ls = getLiveSettings(store);

  const compAddress = d.company_address || ls.compAddress;
  const compPhone = d.company_phone || ls.compPhone;
  const compBranches = d.company_branches || ls.compBranches || (s.branches ? (s.branches.toLowerCase().startsWith('branches:') ? s.branches : `Branches: ${s.branches}`) : '');
  const compEmail = d.company_email || ls.compEmail;
  const regNo = d.reg_no || ls.regNumOnly || '';
  const invNo = d.invoice_number || 'INV-2026-00001';
  const invDate = d.invoice_date || '20/10/2026';
  const custName = d.customer_name || 'Walk-in Customer';
  const custRef = d.customer_ref || '';
  const custAddr = d.customer_address || '';
  const signerRole = d.signer_role || s.signatoryTitle || '';
  const bankName = d.bank_name || ls.bankNameFull || '-';
  const bankAcc = d.bank_account || ls.bankAcc || '-';
  const bankPayee = d.bank_payee || ls.bankHolder || '-';
  const thanks = d.thanks || 'Thank you for your business !';

  const logoLeft = d.images?.logo_left || s.companyLogoLeftUrl || s.logoUrl || '/assets/nintavur_chess_union_logo.png';
  const logoRight = d.images?.logo_right || s.companyLogoRightUrl || s.logoRightUrl || '';
  const watermark = d.images?.watermark || s.watermarkUrl || '/assets/nintavur_chess_union_logo.png';
  const stamp = d.images?.stamp || s.stampUrl || '';
  const signature = d.images?.signature || s.signatureUrl || '';
  const brands = d.images?.brands || s.footerUrl || s.invoiceFooterUrl || '';

  const items = Array.isArray(d.items) && d.items.length ? d.items : [
    {desc:"CAT 6 Cables [M] 1M", unit:240, qty:1},
    {desc:"CAT 6 Cables [G] 1M", unit:790, qty:1},
    {desc:"Network Point", unit:5500, qty:1},
    {desc:"0.65 KVA UPS", unit:12800, qty:1},
    {desc:"Vehicle GPS System [HIGHEND] (06M)", unit:10990, qty:1},
    {desc:"Vehicle GPS System [HIGHEND] (06M)", unit:10990, qty:1},
    {desc:"Vehicle GPS System [HIGHEND] (06M)", unit:10990, qty:1},
    {desc:"Vehicle GPS System [NORMAL] (02M)", unit:7990, qty:1},
    {desc:"EZVIZ H5 4G (3MP,4mm)", unit:26490, qty:1},
    {desc:"SATA SSD Hard Disk 128GB (2Y)", unit:14990, qty:1},
    {desc:"ITECH Triple Lens WiFi Camera V380 Pro (02Y)", unit:16190, qty:1},
    {desc:"ITECH Outdoor 12V 2A Power Supply (06M)", unit:990, qty:1},
    {desc:"ITECH WiFi NVR (01Y)", unit:30500, qty:1},
    {desc:"WiFi 5 Lens Camera (01Y)", unit:16190, qty:1},
    {desc:"ITECH Triple Lens WiFi Camera V380 Pro (02Y)", unit:16190, qty:1}
  ];

  const termsList = Array.isArray(d.terms) && d.terms.length ? d.terms : (
    Array.isArray(s.warrantyTerms) && s.warrantyTerms.length ? s.warrantyTerms.map(t => typeof t === 'string' ? t : t.text).filter(Boolean) : [
      "Warranty covers only for manufacturer’s defects.",
      "Damages, or defects due to other causes such as Negligence, misuse, improper operation, power fluctuation, lightning or other natural disaster, sabotage or accidents are NOT included under this warranty.",
      "Repairs or replacement necessitated by such causes not covered by the warranty are subject to charges for labor time and materials.",
      "03 Months warranty for the repaired parts.",
      "If the warranty sticker damaged or removed, The warranty is Voided.",
      "For repairs, it will take 5 to 7 days minimum according to the repair."
    ]
  );

  const money = (n) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  let subtotal = 0;
  const rowsHtml = items.map((it, i) => {
    const q = Number(it.quantity != null ? it.quantity : (it.qty || 1));
    const u = Number(it.unitPrice != null ? it.unitPrice : (it.unit || 0));
    const dp = (it.discountPrice != null && it.discountPrice !== '') ? Number(it.discountPrice) : ((it.discount != null && it.discount !== '') ? Number(it.discount) : null);
    const amt = q * (dp != null && dp > 0 ? (u - dp) : u);
    subtotal += amt;
    const warr = formatShortWarranty(it.warranty, it.desc || it.name);
    return `<tr><td>${i + 1}</td><td>${esc(it.desc || it.name)}</td><td>${money(u)}</td><td>${warr}</td><td>${dp != null && dp > 0 ? money(dp) : '-'}</td><td>${q}</td><td>${money(amt)}</td></tr>`;
  }).join('');

  const disc = Number(d.total_discount != null ? d.total_discount : (d.totalDiscount != null ? d.totalDiscount : (d.discount || 0)));
  const svc = Number(d.service_charges || 0);
  const adv = Number(d.advance || 0);
  const total = d.invoice_total != null ? Number(d.invoice_total) : (subtotal - disc + svc);
  const grandTotal = d.grand_total != null ? Number(d.grand_total) : total;
  const balance = d.balance != null ? Number(d.balance) : (total - adv);

  const activeEls = (store?.settings?.activeBetaDesign && Array.isArray(store.settings.activeBetaDesign) && store.settings.activeBetaDesign.length)
    ? store.settings.activeBetaDesign
    : (Array.isArray(store?.settings?.invoiceCustomizer?.canvasElements) && store.settings.invoiceCustomizer.canvasElements.length
      ? store.settings.invoiceCustomizer.canvasElements
      : null);

  let savedDesignEls = activeEls;
  if (!savedDesignEls) {
    try {
      const saved = localStorage.getItem('inv-design');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length) savedDesignEls = parsed;
      }
    } catch (_) {}
  }

  const findEl = (predicate) => Array.isArray(savedDesignEls) ? savedDesignEls.find(predicate) : null;
  const elSignRole = findEl(e => e.type === 'text' && (e.text || '').includes('Founder Solution'));
  const elSignBy = findEl(e => e.type === 'text' && (e.text || '').trim() === 'Issued By');
  const elSignLine = findEl(e => e.type === 'line' && e.y >= 960 && e.y <= 990 && e.x >= 550);
  const elStamp = findEl(e => e.type === 'img' && (e.src?.includes('stamp') || e.src?.includes('excel_invoice_img_2')));
  const elSignature = findEl(e => e.type === 'img' && (e.src?.includes('signature') || e.src?.includes('excel_invoice_img_3')));
  const elBankHeader = findEl(e => e.type === 'text' && (e.text || '').includes('BANK DETAILS'));
  const elBankLines = findEl(e => e.type === 'text' && ((e.text || '').includes('Bank') && ((e.text || '').includes('Account') || (e.text || '').includes('Payee'))));
  const elTermsHeader = findEl(e => e.type === 'text' && (e.text || '').includes('TERMS'));
  const elTermsLines = findEl(e => e.type === 'text' && ((e.text || '').includes('Warranty covers only') || (e.text || '').includes('Damages, or defects')));

  const getFsz = (el, fallback) => {
    if (!el) return fallback;
    const s = el.size !== undefined && el.size !== null && el.size !== '' ? el.size : (el.fontSize || null);
    if (s != null) {
      if (typeof s === 'number') return `${s}px`;
      if (typeof s === 'string') {
        const tr = s.trim();
        return tr.endsWith('px') || tr.endsWith('pt') ? tr : `${tr}px`;
      }
    }
    return fallback;
  };
  const getWeight = (el, fallback) => {
    if (!el) return fallback;
    const b = el.bold !== undefined ? el.bold : (el.fontWeight || el.weight);
    if (b === 1 || b === '1' || b === true || b === 'true' || b === 'bold' || b === '700' || b === '800' || b === '900' || b >= 700) return 'bold';
    if (b === 0 || b === '0' || b === false || b === 'false' || b === 'normal' || b === '400') return 'normal';
    return fallback;
  };
  const getFont = (el, fallback = 'inherit') => (el && (el.font || el.fontFamily)) ? (el.font || el.fontFamily) : fallback;
  const getColor = (el, fallback) => (el && el.color) ? el.color : fallback;
  const getStyle = (el, fallback = 'normal') => (el && el.it) ? 'italic' : fallback;
  const getDec = (el, fallback = 'none') => (el && el.ul) ? 'underline' : fallback;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Invoice</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
@page { size: A4; margin: 0; }
*{ box-sizing:border-box; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
html,body{ margin:0; padding:0; }
body{ background:#e5e7eb; font-family:Arial,Helvetica,sans-serif; color:#222; }
.toolbar{ text-align:center; padding:10px; }
.toolbar button{ padding:8px 18px; font-size:14px; cursor:pointer; }
@media print{ body{ background:#fff } .toolbar{ display:none } .page{ box-shadow:none!important; margin:0!important } }
.page{ position:relative; width:210mm; height:297mm; margin:0 auto 10mm; background:#fff; overflow:hidden; box-shadow:0 2px 12px rgba(0,0,0,.25); }
.abs{ position:absolute; }
img{ display:block; }
.page{ --red:#c8161d; --blue:#1d2fb5; --box:#4a7fd6; --line:#c9d3e6; --grey:#000000; }
#logoLeft  { left:9mm; top:11mm; width:50mm; height:20.5mm; object-fit:contain; }
#logoRight { left:152.5mm; top:10.5mm; width:48mm; height:37mm; object-fit:contain; }
.addr{ left:9.5mm; top:27.5mm; width:105mm; font-size:8.3pt; line-height:4.5mm; color:#000000; }
.addr .mail{ color:var(--red); font-weight:bold; text-decoration:underline; font-size:9pt; display:block; margin-top:2mm; }
.title{ left:0; right:0; top:10mm; text-align:center; font:bold 31pt/14mm Cambria,Georgia,"Times New Roman",serif; color:var(--red); }
.reg{ left:13mm; top:50.5mm; font:bold 20pt/9mm Cambria,Georgia,"Times New Roman",serif; color:var(--red); }
.meta{ left:13mm; top:61mm; font-weight:bold; font-size:9pt; line-height:5mm; color:var(--blue); }
.meta div{ display:flex; } .meta span{ display:inline-block; width:34mm; }
.billed{ left:125.5mm; top:49mm; width:75mm; height:23mm; border:1px solid var(--box); border-radius:4mm; padding:3.2mm 4mm; font-size:9.3pt; line-height:4.5mm; color:#000000; }
#watermark{ left:28mm; top:84mm; width:155mm; opacity:.07; }
.items{ left:9mm; top:76mm; width:191.6mm; border-collapse:collapse; table-layout:fixed; font-size:9pt; --rowh:6.1mm; color:#000000; }
.items thead tr { background: #dbeafe !important; }
.items th{ height:8.5mm; font-weight:900; font-size:8.5pt; color:#000000; padding:0 2mm; text-align:center; vertical-align:middle; line-height:3.6mm; background:#dbeafe!important; border:1px solid #93c5fd!important; }
.items td{ height:var(--rowh); padding:0 2mm; border:1px solid var(--line); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:#000000; background:#ffffff; }
.items td:nth-child(2){ text-align:left; }
.items td:nth-child(1), .items td:nth-child(4), .items td:nth-child(6){ text-align:center; }
.items td:nth-child(3), .items td:nth-child(5), .items td:nth-child(7){ text-align:right; }
.items th:nth-child(1){ width:10.5mm } .items th:nth-child(2){ width:74.7mm } .items th:nth-child(3){ width:23.0mm }
.items th:nth-child(4){ width:15.3mm } .items th:nth-child(5){ width:26.8mm } .items th:nth-child(6){ width:14.4mm } .items th:nth-child(7){ width:26.9mm }
.totbox{ left:9mm; top:181mm; width:79.6mm; height:14.8mm; background:#fca5a5; border:1.4px solid #ef4444; border-radius:3.7mm; padding:0 3.7mm; font-weight:700; font-size:9.5pt; color:#7f1d1d; display:flex; flex-direction:column; justify-content:center; gap:1.6mm; box-sizing:border-box; }
.totbox div{ display:flex; justify-content:space-between; align-items:center; } .totbox .l{ flex:1; text-align:left; } .totbox .c{ width:3.7mm; text-align:right; font-weight:900; } .totbox .v{ width:25mm; text-align:right; font-size:10.5pt; font-weight:700; }
.disc{ left:100.5mm; top:181.5mm; width:99.2mm; font:bold 10pt/1.45 Cambria,Georgia,serif; color:#c8161d; }
.disc div{ display:flex; align-items:center; justify-content:flex-end; white-space:nowrap; } .disc .dl{ text-align:right; } .disc .dc{ width:4.8mm; text-align:center; font-weight:700; margin-left:1mm; } .disc .v{ width:30.4mm; text-align:right; font-size:10.5pt; }
.gtotal{ left:101.3mm; top:193.1mm; width:99.2mm; height:11.6mm; background:#93c5fd; border-radius:5.8mm; padding:0 5.3mm 0 4.8mm; display:flex; align-items:center; justify-content:space-between; box-sizing:border-box; }
.gtotal .gt-label{ font-weight:900; font-size:11pt; color:#000000; letter-spacing:0.01em; }
.gtotal .gt-val{ font-weight:900; font-size:12.5pt; color:#000000; }
.termsT{ left:9mm; top:212.5mm; font-weight:${getWeight(elTermsHeader, 'bold')}; font-size:${getFsz(elTermsHeader, '10pt')}; color:${getColor(elTermsHeader, 'var(--red)')}; font-family:${getFont(elTermsHeader, 'inherit')}; font-style:${getStyle(elTermsHeader)}; text-decoration:${getDec(elTermsHeader, 'underline')}; }
.terms{ left:9mm; top:218mm; width:192mm; margin:0; padding-left:3.5mm; font-size:${getFsz(elTermsLines, '7.2pt')}; font-weight:${getWeight(elTermsLines, 'normal')}; font-family:${getFont(elTermsLines, 'inherit')}; font-style:${getStyle(elTermsLines)}; text-decoration:${getDec(elTermsLines)}; color:${getColor(elTermsLines, '#000000')}; line-height:3.3mm; }
.terms li{ margin:0; }
#stamp{ left:120mm; top:237mm; width:52mm; height:33mm; object-fit:contain; }
#signature{ left:160mm; top:243mm; width:28mm; height:14mm; object-fit:contain; }
.sign{ left:150mm; top:258.5mm; width:55mm; text-align:center; }
.sign .ln{ border-bottom:1.2px dashed #222; margin-bottom:1.2mm; height:0; }
.sign .role{ color:${getColor(elSignRole, 'var(--red)')}; font-size:${getFsz(elSignRole, '10.5px')}; font-weight:${getWeight(elSignRole, 'bold')}; font-family:${getFont(elSignRole, 'inherit')}; font-style:${getStyle(elSignRole)}; text-decoration:${getDec(elSignRole)}; white-space:nowrap; }
.sign .by{ color:${getColor(elSignBy, '#000000')}; font-size:${getFsz(elSignBy, '11px')}; font-weight:${getWeight(elSignBy, 'bold')}; font-family:${getFont(elSignBy, 'inherit')}; font-style:${getStyle(elSignBy)}; text-decoration:${getDec(elSignBy)}; margin-top:1mm; white-space:nowrap; }
.bank{ left:13mm; top:248mm; width:64.5mm; height:22.5mm; border:1.4px solid var(--box); border-radius:4mm; padding:2.6mm 4mm; font-size:${getFsz(elBankLines, '8.5pt')}; font-weight:${getWeight(elBankLines, 'bold')}; font-family:${getFont(elBankLines, 'Arial, Helvetica, sans-serif')}; font-style:${getStyle(elBankLines)}; text-decoration:${getDec(elBankLines)}; color:${getColor(elBankLines, 'var(--blue)')}; line-height:4.4mm; }
.bank h4{ margin:0 0 1.5mm; text-align:center; color:${getColor(elBankHeader, 'var(--red)')}; font-size:${getFsz(elBankHeader, '10pt')}; font-weight:${getWeight(elBankHeader, 'bold')}; font-family:${getFont(elBankHeader, 'inherit')}; font-style:${getStyle(elBankHeader)}; text-decoration:${getDec(elBankHeader, 'underline')}; }
.bank div{ display:flex; } .bank span{ width:14mm; }
.thanks{ left:0; right:0; top:274.5mm; text-align:center; font-weight:bold; font-size:10.5pt; color:var(--blue); }
#brands{ left:0; top:280.5mm; width:210mm; height:16.5mm; object-fit:fill; }
</style>
</head>
<body>
<div class="toolbar"><button onclick="window.print()">Print / Save as PDF</button></div>
<div class="page" id="invoice">
  <img class="abs" id="watermark" src="${watermark}" alt="" onerror="this.style.visibility='hidden'">
  <img class="abs" id="logoLeft" src="${logoLeft}" alt="Company logo" onerror="this.style.visibility='hidden'">
  <img class="abs" id="logoRight" src="${logoRight}" alt="Tagline logo" onerror="this.style.visibility='hidden'">

  <div class="abs addr">
    <span>${compAddress}</span><br>
    <span>Tel / Whatsapp : ${compPhone}</span><br>
    <span>${compBranches}</span>
    <span class="mail">${compEmail}</span>
  </div>

  <div class="abs title">INVOICE</div>
  <div class="abs reg">REG NO : <span>${regNo}</span></div>
  <div class="abs meta">
    <div><span>INVOICE NUMBER</span>: <b>${invNo}</b></div>
    <div><span>INVOICE DATE</span>: <b>${invDate}</b></div>
  </div>

  <div class="abs billed">
    BILLED TO:<br>
    <span>${custName}</span><br>
    <span>${custRef}</span><br>
    <span>${custAddr}</span>
  </div>

  <table class="abs items" id="itemsTable">
    <thead><tr style="height:32px;background:#dbeafe;"><th style="border:1px solid #93c5fd;background:#dbeafe;text-align:center;">No</th><th style="border:1px solid #93c5fd;background:#dbeafe;text-align:center;">Item Description</th><th style="border:1px solid #93c5fd;background:#dbeafe;text-align:center;">Unit Price (LKR)</th><th style="border:1px solid #93c5fd;background:#dbeafe;text-align:center;">War.</th><th style="border:1px solid #93c5fd;background:#dbeafe;text-align:center;">Discount Amount<br>(LKR)</th><th style="border:1px solid #93c5fd;background:#dbeafe;text-align:center;">Qty</th><th style="border:1px solid #93c5fd;background:#dbeafe;text-align:center;">Amount (LKR)</th></tr></thead>
    <tbody id="itemsBody">${rowsHtml}</tbody>
  </table>

  <div class="abs totbox">
    <div><span class="l">Advance Payment (LKR)</span><span class="c">:</span><span class="v">${money(adv)}</span></div>
    <div><span class="l">Balance Payment (LKR)</span><span class="c">:</span><span class="v">${money(balance)}</span></div>
  </div>

  <div class="abs disc">
    <div><span class="dl">Total Discount (LKR)</span><span class="dc">:</span><span class="v">${money(disc)}</span></div>
    <div><span class="dl">Service &amp; Transport Charges (LKR)</span><span class="dc">:</span><span class="v">${money(svc)}</span></div>
  </div>
  <div class="abs gtotal"><span class="gt-label">${isQuotation ? 'QUOTATION TOTAL (LKR):' : 'INVOICE TOTAL (LKR):'}</span><span class="gt-val">${money(grandTotal)}</span></div>

  <div class="abs termsT">TERMS AND CONDITION :</div>
  <ul class="abs terms" id="terms">
    ${termsList.map(t => `<li>${t.replace(/^•\s*/, '')}</li>`).join('')}
  </ul>

  ${elStamp ? `<img class="abs" id="stamp" src="${stamp}" alt="Stamp" onerror="this.style.visibility='hidden'">` : ''}
  ${elSignature ? `<img class="abs" id="signature" src="${signature}" alt="Signature" onerror="this.style.visibility='hidden'">` : ''}
  ${(elSignRole || elSignBy || elSignLine) ? `
  <div class="abs sign">
    ${elSignLine ? '<div class="ln"></div>' : ''}
    ${elSignRole ? `<div class="role">${signerRole}</div>` : ''}
    ${elSignBy ? '<div class="by">Issued By</div>' : ''}
  </div>` : ''}

  <div class="abs bank">
    <h4>BANK DETAILS</h4>
    <div><span>Bank</span>: &nbsp;<b>${bankName}</b></div>
    <div><span>Account</span>: &nbsp;<b>${bankAcc}</b></div>
    <div><span>Payee</span>: &nbsp;<b>${bankPayee}</b></div>
  </div>

  <div class="abs thanks">${thanks}</div>
  <img class="abs" id="brands" src="${brands}" alt="Brands" onerror="this.style.visibility='hidden'">
</div>
</body>
</html>`;
}

export function renderInvoiceCustomizerBeta(container, store, switchTab) {
  // Clean up any previously attached global keydown / resize listeners if switching back
  if (window._invDesignerCleanup) {
    window._invDesignerCleanup();
  }

  // Premium vector SVG icons (Feather/Lucide style, crisp & lightweight)
  const ICONS = {
    // Navigation / Rail
    design: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1-.23-.27-.38-.62-.38-1 0-.83.67-1.5 1.5-1.5H16c3.31 0 6-2.69 6-6 0-5.5-4.5-10-10-10z"/></svg>`,
    elements: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>`,
    text: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>`,
    uploads: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`,
    watermark: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`,
    footer: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="7" y1="18" x2="11" y2="18"/><line x1="15" y1="18" x2="17" y2="18"/></svg>`,
    settings: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    layers: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`,

    // Action Buttons
    clone: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
    edit: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>`,
    trash: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>`,
    save: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>`,
    undo: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>`,
    redo: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`,
    fullscreen: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>`,
    print: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>`,
    rotateCw: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`,
    rotateCcw: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>`,
    center: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="22" y1="12" x2="18" y2="12"/><line x1="6" y1="12" x2="2" y2="12"/><line x1="12" y1="6" x2="12" y2="2"/><line x1="12" y1="22" x2="12" y2="18"/></svg>`,
    up: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>`,
    down: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`,
    alignHLeft: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="4" x2="5" y2="20"/><rect x="9" y="7" width="10" height="10" rx="1.5"/></svg>`,
    alignHCenter: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="3" x2="12" y2="21"/><rect x="6" y="7" width="12" height="10" rx="1.5"/></svg>`,
    alignHRight: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="4" x2="19" y2="20"/><rect x="5" y="7" width="10" height="10" rx="1.5"/></svg>`,
    alignVTop: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="5" x2="20" y2="5"/><rect x="7" y="9" width="10" height="10" rx="1.5"/></svg>`,
    alignVMiddle: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><rect x="7" y="6" width="10" height="12" rx="1.5"/></svg>`,
    alignVBottom: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="19" x2="20" y2="19"/><rect x="7" y="5" width="10" height="10" rx="1.5"/></svg>`,
    lock: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
    plus: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
    folder: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`,
    table: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/></svg>`,
    badge: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>`,
    user: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    building: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2" ry="2"/><line x1="9" y1="22" x2="9" y2="12"/><line x1="15" y1="22" x2="15" y2="12"/><line x1="8" y1="6" x2="8.01" y2="6"/><line x1="16" y1="6" x2="16.01" y2="6"/><line x1="12" y1="6" x2="12.01" y2="6"/><line x1="12" y1="10" x2="12.01" y2="10"/><line x1="8" y1="10" x2="8.01" y2="10"/><line x1="16" y1="10" x2="16.01" y2="10"/></svg>`,
    fileText: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
    bank: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="21" x2="21" y2="21"/><line x1="3" y1="10" x2="21" y2="10"/><polyline points="3 10 12 3 21 10"/><line x1="5" y1="10" x2="5" y2="21"/><line x1="19" y1="10" x2="19" y2="21"/><line x1="10" y1="10" x2="10" y2="21"/><line x1="14" y1="10" x2="14" y2="21"/></svg>`,
    shield: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    signature: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l4 4 14-14-4-4-14 14z"/><path d="M14 7l4 4"/></svg>`,
    image: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`,
    stamp: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>`,
    chart: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`,
    sigma: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 4 6 4 13 12 6 20 18 20"/></svg>`,
    alignLeft: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="17" y1="10" x2="3" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="17" y1="18" x2="3" y2="18"/></svg>`,
    alignCenter: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="10" x2="6" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="18" y1="18" x2="6" y2="18"/></svg>`,
    alignRight: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="21" y1="10" x2="7" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="21" y1="18" x2="7" y2="18"/></svg>`,
    alignJustify: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="21" y1="10" x2="3" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="21" y1="18" x2="3" y2="18"/></svg>`
  };

  container.innerHTML = `
    <style id="inv-designer-styles">
      .inv-designer-app {
        --bg: #14161f;
        --ui: #1e1b2e;
        --tx: #f3f4f6;
        --mu: #9ca3af;
        --bd: #2d2945;
        --ac: #000000;
        box-sizing: border-box;
        font: 13px system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif;
        color: var(--tx);
        background: var(--bg);
        display: flex;
        flex-direction: column;
        height: calc(100vh - 100px);
        min-height: 720px;
        border-radius: 14px;
        overflow: hidden;
        box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        border: 1px solid var(--bd);
        position: relative;
      }
      [data-theme="dark"] .inv-designer-app {
        --bg: #14161f;
        --ui: #1e1b2e;
        --tx: #f3f4f6;
        --mu: #9ca3af;
        --bd: #2d2945;
        --ac: #a78bfa;
      }
      .inv-designer-app.is-fullscreen {
        position: fixed !important;
        inset: 0 !important;
        top: 0 !important;
        left: 0 !important;
        right: 0 !important;
        bottom: 0 !important;
        width: 100vw !important;
        height: 100vh !important;
        max-width: 100vw !important;
        max-height: 100vh !important;
        z-index: 999999 !important;
        border-radius: 0 !important;
        margin: 0 !important;
        border: none !important;
      }
      .inv-designer-app * { box-sizing: border-box; }
      .inv-designer-app button, .inv-designer-app select, .inv-designer-app input { font: inherit; color: var(--tx); }
      
      .inv-designer-app .top {
        background: linear-gradient(90deg, #1e1b2e 0%, #29243f 50%, #1e1b2e 100%);
        border-bottom: 1px solid var(--bd);
        color: #fff;
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 14px;
        flex-wrap: wrap;
        user-select: none;
      }
      .inv-designer-app .top b { font-size: 15px; margin-right: auto; display: flex; align-items: center; gap: 8px; font-weight: 700; letter-spacing: -0.2px; }
      .inv-designer-app .top button {
        background: rgba(255,255,255,0.08);
        color: #f3f4f6;
        border: 1px solid rgba(255,255,255,0.12);
        border-radius: 6px;
        padding: 6px 12px;
        cursor: pointer;
        font-weight: 500;
        transition: 0.15s ease;
        display: inline-flex;
        align-items: center;
        gap: 5px;
      }
      .inv-designer-app .top button:hover { background: rgba(255,255,255,0.18); border-color: rgba(255,255,255,0.25); color: #fff; }
      .inv-designer-app .top .w { background: #000000; color: #fff; font-weight: 700; border-color: #000000; box-shadow: 0 2px 8px rgba(0,0,0,0.3); }
      .inv-designer-app .top .w:hover { background: #111827; border-color: #111827; }
      
      .inv-designer-app .ctx {
        background: var(--ui);
        border-bottom: 1px solid var(--bd);
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        padding: 6px 10px;
        align-items: center;
        user-select: none;
      }
      .inv-designer-app .ctx button, .inv-designer-app .ctx select {
        background: var(--bg);
        border: 1px solid var(--bd);
        border-radius: 6px;
        min-width: 30px;
        height: 30px;
        padding: 0 7px;
        cursor: pointer;
        transition: 0.15s ease;
      }
      .inv-designer-app .ctx button:hover { border-color: var(--ac); }
      .inv-designer-app .ctx .on { background: var(--ac); color: #fff; border-color: var(--ac); }
      .inv-designer-app .ctx input[type=color] { width: 30px; height: 30px; padding: 0; border: 1px solid var(--bd); background: none; cursor: pointer; border-radius: 6px; }
      .inv-designer-app .ctx input[type=number] { width: 54px; height: 30px; border: 1px solid var(--bd); border-radius: 6px; background: var(--bg); padding: 0 4px; }
      .inv-designer-app .ctx input[type=range] { width: 70px; }
      .inv-designer-app .g { display: flex; gap: 3px; align-items: center; padding-right: 6px; margin-right: 2px; border-right: 1px solid var(--bd); }
      .inv-designer-app .g small { color: var(--mu); font-size: 10px; font-weight: 600; text-transform: uppercase; margin-right: 1px; }
      .inv-designer-app .color-badge-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        background: var(--bg);
        border: 1px solid var(--bd);
        border-radius: 6px;
        padding: 0 7px;
        height: 30px;
        cursor: pointer;
        transition: 0.15s ease;
      }
      .inv-designer-app .color-badge-btn:hover {
        border-color: var(--ac);
      }
      .inv-designer-app .color-preview-chip {
        width: 16px;
        height: 16px;
        border-radius: 4px;
        border: 1px solid rgba(0,0,0,0.2);
        box-shadow: 0 1px 3px rgba(0,0,0,0.12);
        display: inline-block;
      }
      .inv-designer-app .canva-color-popover {
        position: absolute;
        top: 38px;
        left: 0;
        width: 260px;
        background: var(--ui);
        border: 1px solid var(--bd);
        border-radius: 12px;
        box-shadow: 0 12px 35px rgba(0,0,0,0.22);
        padding: 12px;
        z-index: 1000;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .inv-designer-app .canva-color-popover.hide { display: none; }
      .inv-designer-app .canva-color-popover .popover-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .inv-designer-app .canva-color-popover .popover-title {
        font-size: 12px;
        font-weight: 700;
        color: var(--tx);
      }
      .inv-designer-app .canva-color-popover .popover-close {
        background: none;
        border: none;
        cursor: pointer;
        font-size: 13px;
        color: var(--mu);
        padding: 2px 4px;
      }
      .inv-designer-app .canva-color-popover .popover-close:hover { color: var(--tx); }
      .inv-designer-app .canva-color-popover .custom-color-row {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 6px 8px;
        background: var(--bg);
        border: 1px solid var(--bd);
        border-radius: 8px;
        cursor: pointer;
        transition: 0.15s;
      }
      .inv-designer-app .canva-color-popover .custom-color-row:hover {
        border-color: var(--ac);
      }
      .inv-designer-app .canva-color-popover .rainbow-gradient-icon {
        width: 24px;
        height: 24px;
        border-radius: 6px;
        background: conic-gradient(red, yellow, lime, aqua, blue, magenta, red);
        color: #fff;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 900;
        font-size: 14px;
        text-shadow: 0 1px 2px rgba(0,0,0,0.6);
      }
      .inv-designer-app .canva-color-popover .color-section-label {
        font-size: 10px;
        font-weight: 700;
        color: var(--mu);
        letter-spacing: 0.5px;
        text-transform: uppercase;
        margin-top: 2px;
      }
      .inv-designer-app .canva-color-popover .swatches-grid {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: 6px;
      }
      .inv-designer-app .canva-color-popover .swatch-btn {
        width: 26px;
        height: 26px;
        border-radius: 6px;
        border: 1px solid rgba(0,0,0,0.18);
        cursor: pointer;
        transition: transform 0.12s, box-shadow 0.12s;
        box-shadow: 0 1px 3px rgba(0,0,0,0.08);
      }
      .inv-designer-app .canva-color-popover .swatch-btn:hover {
        transform: scale(1.18);
        box-shadow: 0 3px 8px rgba(0,0,0,0.25);
        z-index: 2;
      }
      .inv-designer-app .canva-spacing-popover {
        position: absolute;
        top: 38px;
        left: 0;
        width: 250px;
        background: var(--ui);
        border: 1px solid var(--bd);
        border-radius: 12px;
        box-shadow: 0 12px 35px rgba(0,0,0,0.25);
        padding: 12px;
        z-index: 1000;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .inv-designer-app .canva-spacing-popover.hide { display: none; }
      .inv-designer-app .canva-spacing-popover .popover-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .inv-designer-app .canva-spacing-popover .popover-title {
        font-size: 12px;
        font-weight: 700;
        color: var(--tx);
      }
      .inv-designer-app .canva-spacing-popover .popover-close {
        background: none;
        border: none;
        cursor: pointer;
        font-size: 13px;
        color: var(--mu);
        padding: 2px 4px;
      }
      .inv-designer-app .canva-spacing-popover .popover-close:hover { color: var(--tx); }
      .inv-designer-app .canva-spacing-popover .spacing-row {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .inv-designer-app .canva-spacing-popover .spacing-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 11px;
        font-weight: 700;
        color: var(--tx);
      }
      .inv-designer-app .canva-spacing-popover .spacing-val {
        font-family: monospace;
        font-size: 11px;
        color: var(--ac);
        background: rgba(0,0,0,0.18);
        padding: 2px 6px;
        border-radius: 4px;
        border: 1px solid var(--bd);
      }
      .inv-designer-app .canva-spacing-popover .spacing-controls {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .inv-designer-app .canva-spacing-popover input[type="range"] {
        flex: 1;
        cursor: pointer;
      }
      .inv-designer-app .canva-spacing-popover .spacing-btn {
        width: 24px;
        height: 24px;
        padding: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 800;
        font-size: 13px;
        border-radius: 4px;
      }
      
      .inv-designer-app .main { flex: 1; display: flex; min-height: 0; position: relative; }
      .inv-designer-app .rail { width: 68px; background: #1e1b2e; display: flex; flex-direction: column; padding: 8px 0; flex: none; user-select: none; }
      .inv-designer-app .rail button {
        background: none;
        border: 0;
        color: #c9c5dd;
        padding: 12px 2px;
        cursor: pointer;
        font-size: 11px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        transition: 0.2s;
      }
      .inv-designer-app .rail button span {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
      }
      .inv-designer-app .rail button.on { background: #000000; color: #fff; }
      .inv-designer-app .rail button:hover:not(.on) { background: #2c2745; color: #fff; }
      
      .inv-designer-app #panel {
        width: 330px;
        background: #18191b;
        color: #f3f4f6;
        border-right: 1px solid #2d2f34;
        overflow-y: auto;
        overflow-x: hidden;
        padding: 14px 12px 28px;
        flex: none;
      }
      .inv-designer-app #panel::-webkit-scrollbar { width: 5px; }
      .inv-designer-app #panel::-webkit-scrollbar-track { background: transparent; }
      .inv-designer-app #panel::-webkit-scrollbar-thumb { background: #374151; border-radius: 999px; }
      .inv-designer-app #panel::-webkit-scrollbar-thumb:hover { background: #4b5563; }
      .inv-designer-app #panel.hide { display: none; }
      .inv-designer-app #panel h3 { margin: 0 0 10px; font-size: 14px; font-weight: 700; color: #f3f4f6; }
      .inv-designer-app #panel h4 { margin: 16px 0 8px; color: #9ca3af; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; }
      
      /* Canva Template Drawer Styles */
      .inv-designer-app .canva-search-bar {
        position: relative;
        display: flex;
        align-items: center;
        background: #252627;
        border: 1px solid #383a3f;
        border-radius: 8px;
        padding: 6px 10px;
        margin-bottom: 12px;
        transition: border-color 0.15s, box-shadow 0.15s;
      }
      .inv-designer-app .canva-search-bar:focus-within {
        border-color: #ffffff;
        box-shadow: 0 0 0 2px rgba(255,255,255, 0.25);
      }
      .inv-designer-app .canva-search-bar input {
        background: transparent;
        border: none;
        outline: none;
        color: #f3f4f6;
        font-size: 12.5px;
        width: 100%;
        margin-left: 8px;
      }
      .inv-designer-app .canva-search-bar input::placeholder { color: #8c9099; }
      
      .inv-designer-app .canva-section-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin: 16px 0 10px;
        padding: 0 2px;
      }
      .inv-designer-app .canva-section-header:first-of-type { margin-top: 4px; }
      .inv-designer-app .canva-section-title {
        font-size: 15px;
        font-weight: 700;
        color: #f3f4f6;
        letter-spacing: -0.2px;
        margin: 0;
      }
      .inv-designer-app .canva-see-all-btn {
        background: none;
        border: none;
        color: #a6abb4;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        padding: 2px 6px;
        border-radius: 4px;
        transition: color 0.15s, background 0.15s;
      }
      .inv-designer-app .canva-see-all-btn:hover {
        color: #ffffff;
        background: rgba(255, 255, 255, 0.08);
      }
      
      .inv-designer-app .canva-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
      }
      
      .inv-designer-app .canva-card {
        position: relative;
        display: flex;
        flex-direction: column;
        border-radius: 8px;
        overflow: hidden;
        cursor: pointer;
        background: #25262b;
        transition: transform 0.18s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.18s, border-color 0.18s;
        border: 2px solid transparent;
      }
      .inv-designer-app .canva-card:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
        border-color: rgba(255, 255, 255, 0.35);
      }
      .inv-designer-app .canva-card.is-active {
        border-color: #a855f7 !important;
        box-shadow: 0 0 0 2px #a855f7, 0 0 18px rgba(168, 85, 247, 0.75), 0 0 35px rgba(147, 51, 234, 0.45) !important;
        animation: canvaActiveGlow 2.4s infinite alternate ease-in-out;
      }
      @keyframes canvaActiveGlow {
        0% { box-shadow: 0 0 0 2px #a855f7, 0 0 14px rgba(168, 85, 247, 0.65), 0 0 28px rgba(147, 51, 234, 0.35); }
        100% { box-shadow: 0 0 0 2.5px #c084fc, 0 0 24px rgba(192, 132, 252, 0.9), 0 0 45px rgba(168, 85, 247, 0.55); }
      }
      
      .inv-designer-app .canva-th {
        width: 100%;
        aspect-ratio: 1 / 1;
        position: relative;
        overflow: hidden;
        background: #ffffff;
      }
      .inv-designer-app .canva-th > .canva-th-sheet {
        transform: scale(var(--th-scale, 0.185));
        transform-origin: top left;
        width: 794px;
        height: 1123px;
        position: absolute;
        top: 0;
        left: 0;
        background: #ffffff;
        pointer-events: none;
      }
      
      .inv-designer-app .canva-card-badge {
        position: absolute;
        bottom: 7px;
        right: 7px;
        background: rgba(15, 23, 42, 0.88);
        backdrop-filter: blur(4px);
        color: #ffffff;
        font-size: 10px;
        font-weight: 800;
        padding: 2.5px 7px;
        border-radius: 999px;
        display: inline-flex;
        align-items: center;
        gap: 3px;
        border: 1px solid rgba(255, 255, 255, 0.18);
        box-shadow: 0 2px 6px rgba(0,0,0,0.45);
        z-index: 5;
        pointer-events: none;
        letter-spacing: 0.4px;
      }

      
      .inv-designer-app .canva-card-footer {
        padding: 7px 8px;
        background: #1f2024;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
      }
      .inv-designer-app .canva-card-title {
        font-size: 11px;
        font-weight: 600;
        color: #f3f4f6;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        flex: 1;
        min-width: 0;
      }
      .inv-designer-app .canva-card-actions {
        display: flex;
        align-items: center;
        gap: 2px;
        opacity: 0.85;
        transition: opacity 0.15s;
      }
      .inv-designer-app .canva-card:hover .canva-card-actions {
        opacity: 1;
      }
      .inv-designer-app .canva-action-btn {
        background: transparent;
        border: none;
        color: #9ca3af;
        cursor: pointer;
        padding: 3px;
        border-radius: 4px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        transition: all 0.12s;
      }
      .inv-designer-app .canva-action-btn:hover {
        color: #ffffff;
        background: rgba(255, 255, 255, 0.12);
      }
      .inv-designer-app .canva-action-btn.btn-del:hover {
        color: #f87171;
        background: rgba(239, 68, 68, 0.2);
      }

      /* Multi-Template Selection & Compare Engine Styles */
      .inv-designer-app .canva-card-select-box {
        position: absolute;
        top: 6px;
        left: 6px;
        width: 22px;
        height: 22px;
        border-radius: 6px;
        background: rgba(15, 23, 42, 0.85);
        backdrop-filter: blur(4px);
        border: 1.5px solid rgba(255, 255, 255, 0.4);
        display: flex;
        align-items: center;
        justify-content: center;
        color: #ffffff;
        font-size: 13px;
        font-weight: 900;
        cursor: pointer;
        z-index: 10;
        transition: all 0.15s cubic-bezier(0.16, 1, 0.3, 1);
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
      }
      .inv-designer-app .canva-card-select-box:hover {
        transform: scale(1.1);
        border-color: #818cf8;
        background: rgba(99, 102, 241, 0.5);
      }
      /* Multi-Template Selection & Compare Engine Styles */
      .inv-designer-app .canva-card-select-box {
        position: absolute;
        top: 6px;
        left: 6px;
        width: 20px;
        height: 20px;
        border-radius: 4px;
        background: rgba(15, 23, 42, 0.75);
        backdrop-filter: blur(4px);
        border: 1px solid rgba(255, 255, 255, 0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        color: #ffffff;
        font-size: 11px;
        font-weight: 800;
        cursor: pointer;
        z-index: 10;
        transition: all 0.15s ease;
      }
      .inv-designer-app .canva-card-select-box:hover {
        border-color: #6366f1;
        background: rgba(99, 102, 241, 0.4);
      }
      .inv-designer-app .canva-card-select-box.is-checked {
        background: #4f46e5 !important;
        border-color: #818cf8 !important;
      }
      .inv-designer-app .canva-card.is-multi-selected {
        border-color: #4f46e5 !important;
        box-shadow: 0 0 0 1.5px #4f46e5 !important;
      }

      /* Compare & Sync Modal Overlay & Dialog */
      #compare-sync-modal-overlay {
        position: fixed !important;
        inset: 0 !important;
        background: rgba(0, 0, 0, 0.6) !important;
        backdrop-filter: blur(6px) !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        z-index: 10000000 !important;
        padding: 16px !important;
        box-sizing: border-box !important;
      }
      #compare-sync-modal-overlay.hide {
        display: none !important;
      }

      /* Minimalist Dialog System: Dark (Default) & White Background (Light Theme) */
      .compare-sync-dialog {
        --cs-bg: #131416;
        --cs-surface: #18191c;
        --cs-surface-hover: #1f2024;
        --cs-border: #27282d;
        --cs-border-subtle: #212226;
        --cs-text: #f4f4f5;
        --cs-text-secondary: #a1a1aa;
        --cs-text-muted: #71717a;
        --cs-accent: #6366f1;
        --cs-accent-text: #ffffff;
        --cs-card-bg: #18191c;
        --cs-card-border: #26272c;
        --cs-card-hover-border: #383a42;
        --cs-card-checked-bg: rgba(99, 102, 241, 0.05);
        --cs-card-checked-border: #4f46e5;
        --cs-chip-bg: #202126;
        --cs-chip-border: #2c2e35;
        --cs-btn-secondary-bg: #202126;
        --cs-btn-secondary-border: #2c2e35;
        --cs-btn-secondary-text: #d4d4d8;

        background: var(--cs-bg);
        color: var(--cs-text);
        border: 1px solid var(--cs-border);
        border-radius: 12px;
        width: 780px;
        max-width: 95vw;
        max-height: 88vh;
        display: flex;
        flex-direction: column;
        box-shadow: 0 20px 45px rgba(0, 0, 0, 0.55);
        overflow: hidden;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Inter", sans-serif;
        animation: compareModalIn 0.16s ease-out;
      }

      /* Clean Minimalist White Background (Light Mode) */
      .compare-sync-dialog.is-light-theme {
        --cs-bg: #ffffff;
        --cs-surface: #f8fafc;
        --cs-surface-hover: #f1f5f9;
        --cs-border: #e2e8f0;
        --cs-border-subtle: #edf2f7;
        --cs-text: #0f172a;
        --cs-text-secondary: #475569;
        --cs-text-muted: #64748b;
        --cs-accent: #0f172a;
        --cs-accent-text: #ffffff;
        --cs-card-bg: #ffffff;
        --cs-card-border: #e2e8f0;
        --cs-card-hover-border: #cbd5e1;
        --cs-card-checked-bg: #f8fafc;
        --cs-card-checked-border: #0f172a;
        --cs-chip-bg: #f1f5f9;
        --cs-chip-border: #e2e8f0;
        --cs-btn-secondary-bg: #ffffff;
        --cs-btn-secondary-border: #e2e8f0;
        --cs-btn-secondary-text: #1e293b;

        box-shadow: 0 20px 45px rgba(0, 0, 0, 0.12);
      }

      @keyframes compareModalIn {
        from { opacity: 0; transform: scale(0.97) translateY(4px); }
        to { opacity: 1; transform: scale(1) translateY(0); }
      }

      .diff-item-card {
        background: var(--cs-card-bg);
        border: 1px solid var(--cs-card-border);
        border-radius: 8px;
        padding: 10px 12px;
        margin-bottom: 6px;
        display: flex;
        align-items: flex-start;
        gap: 10px;
        transition: all 0.12s ease;
        cursor: pointer;
      }
      .diff-item-card:hover {
        border-color: var(--cs-card-hover-border);
        background: var(--cs-surface-hover);
      }
      .diff-item-card.is-checked {
        border-color: var(--cs-card-checked-border);
        background: var(--cs-card-checked-bg);
      }
      .diff-item-checkbox {
        width: 16px;
        height: 16px;
        margin-top: 2px;
        accent-color: var(--cs-accent);
        cursor: pointer;
        flex-shrink: 0;
      }
      .diff-chip-row {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        margin-top: 5px;
        font-size: 11px;
        color: var(--cs-text-secondary);
      }
      .diff-chip {
        padding: 2px 7px;
        border-radius: 4px;
        background: var(--cs-chip-bg);
        border: 1px solid var(--cs-chip-border);
        font-size: 11px;
        font-family: inherit;
        white-space: nowrap;
        max-width: 260px;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .diff-chip-target {
        color: var(--cs-text-muted);
      }
      .diff-chip-source {
        color: var(--cs-text);
        font-weight: 600;
      }
      .diff-arrow {
        color: var(--cs-text-muted);
        font-size: 11px;
      }
      .diff-tag {
        font-size: 10px;
        font-weight: 600;
        padding: 1px 6px;
        border-radius: 4px;
        background: var(--cs-chip-bg);
        border: 1px solid var(--cs-chip-border);
        color: var(--cs-text-muted);
        text-transform: uppercase;
        letter-spacing: 0.3px;
      }
      .diff-tag-variant {
        color: #ef4444;
        background: rgba(239, 68, 68, 0.08);
        border-color: rgba(239, 68, 68, 0.2);
      }

      /* In-App Dialog Modal for Confirmation / Renaming / Saving */
      .inv-designer-app .customizer-modal-overlay,
      #customizer-modal-overlay {
        position: fixed !important;
        inset: 0 !important;
        background: rgba(0, 0, 0, 0.68) !important;
        backdrop-filter: blur(5px) !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        z-index: 99999999 !important;
      }
      .inv-designer-app .customizer-modal-overlay.hide,
      #customizer-modal-overlay.hide {
        display: none !important;
      }
      .inv-designer-app .customizer-modal-card {
        background: var(--ui);
        color: var(--tx);
        border: 1px solid var(--bd);
        border-radius: 12px;
        width: 380px;
        max-width: 90vw;
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.4);
        padding: 20px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        animation: modalPopIn 0.15s ease-out;
      }
      @keyframes modalPopIn {
        from { transform: scale(0.94); opacity: 0; }
        to { transform: scale(1); opacity: 1; }
      }
      .inv-designer-app .customizer-modal-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .inv-designer-app .customizer-modal-header h3 {
        margin: 0;
        font-size: 15px;
        font-weight: 700;
        color: var(--tx);
      }
      .inv-designer-app .customizer-modal-close {
        background: none;
        border: none;
        font-size: 16px;
        cursor: pointer;
        color: var(--mu);
        padding: 4px;
        line-height: 1;
      }
      .inv-designer-app .customizer-modal-close:hover {
        color: var(--tx);
      }
      .inv-designer-app .customizer-modal-body {
        font-size: 13px;
        color: var(--tx);
        line-height: 1.5;
      }
      .inv-designer-app .customizer-modal-input {
        width: 100%;
        margin-top: 10px;
        padding: 8px 10px;
        border: 1.5px solid var(--bd);
        border-radius: 6px;
        background: var(--bg);
        color: var(--tx);
        font-size: 13px;
        outline: none;
        box-sizing: border-box;
      }
      .inv-designer-app .customizer-modal-input:focus {
        border-color: var(--ac);
      }
      .inv-designer-app .customizer-modal-footer {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 4px;
      }
      .inv-designer-app .customizer-modal-btn {
        padding: 8px 14px;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        border: 1px solid var(--bd);
        background: var(--bg);
        color: var(--tx);
        transition: 0.15s ease;
      }
      .inv-designer-app .customizer-modal-btn:hover {
        background: var(--ui);
        border-color: var(--ac);
      }
      .inv-designer-app .customizer-modal-btn.btn-confirm {
        background: var(--ac);
        color: #fff;
        border-color: var(--ac);
      }
      .inv-designer-app .customizer-modal-btn.btn-confirm:hover {
        opacity: 0.9;
      }
      .inv-designer-app .customizer-modal-btn.btn-danger {
        background: #ef4444;
        color: #fff;
        border-color: #ef4444;
      }
      .inv-designer-app .customizer-modal-btn.btn-danger:hover {
        background: #dc2626;
      }
      
      .inv-designer-app .pb {
        display: flex;
        align-items: center;
        gap: 8px;
        width: 100%;
        text-align: left;
        background: var(--bg);
        border: 1px solid var(--bd);
        border-radius: 8px;
        padding: 9px 12px;
        margin-bottom: 6px;
        cursor: pointer;
        font-weight: 500;
        transition: 0.15s ease;
        color: var(--tx);
      }
      .inv-designer-app .pb:hover { border-color: var(--ac); color: var(--ac); background: var(--ui); }
      .inv-designer-app .pb svg { flex-shrink: 0; }
      
      .inv-designer-app .shp { height: 62px; background: var(--bg); border: 1px solid var(--bd); border-radius: 8px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: 0.15s; }
      .inv-designer-app .shp:hover { border-color: var(--ac); background: var(--ui); }
      .inv-designer-app .shp i { display: block; background: #000000; }
      
      .inv-designer-app #area { flex: 1; overflow: auto; padding: 32px; background: #dfe3ec; display: flex; align-items: flex-start; justify-content: center; }
      [data-theme="dark"] .inv-designer-app #area { background: #0c0e12; }
      .inv-designer-app #wrap { transform-origin: top left; margin: 0 auto; }
      .inv-designer-app #page { position: relative; width: 794px; height: 1123px; background: #fff; color: #111; box-shadow: 0 10px 40px rgba(0,0,0,0.28); overflow: hidden; transform-origin: top left; }
      
      .inv-designer-app .el { position: absolute; cursor: move; white-space: pre-wrap; line-height: 1.3; user-select: none; }
      .inv-designer-app .el .c { width: 100%; height: 100%; outline: none; overflow: hidden; user-select: text; }
      .inv-designer-app .el img { width: 100%; height: 100%; object-fit: contain; pointer-events: none; }
      .inv-designer-app .el.sel { outline: 1.5px solid #000000; }
      .inv-designer-app .el .canva-controls { display: none; }
      .inv-designer-app .el.sel .canva-controls { display: block; }

      .inv-designer-app .canva-corner-handle {
        position: absolute;
        width: 12px;
        height: 12px;
        background: #ffffff;
        border: 2px solid #000000;
        border-radius: 50%;
        z-index: 15;
        box-shadow: 0 1px 4px rgba(0,0,0,0.25);
        box-sizing: border-box;
      }
      .inv-designer-app .canva-h-tl { top: -6px; left: -6px; cursor: nwse-resize; }
      .inv-designer-app .canva-h-tr { top: -6px; right: -6px; cursor: nesw-resize; }
      .inv-designer-app .canva-h-bl { bottom: -6px; left: -6px; cursor: nesw-resize; }
      .inv-designer-app .canva-h-br { bottom: -6px; right: -6px; cursor: nwse-resize; }

      .inv-designer-app .canva-edge-handle {
        position: absolute;
        background: #ffffff;
        border: 1.5px solid #000000;
        z-index: 14;
        box-shadow: 0 1px 3px rgba(0,0,0,0.2);
        box-sizing: border-box;
        transition: background 0.1s ease;
      }
      .inv-designer-app .canva-edge-handle:hover,
      .inv-designer-app .canva-corner-handle:hover {
        background: #ede9fe;
      }
      .inv-designer-app .canva-h-t {
        top: -4px;
        left: 50%;
        transform: translateX(-50%);
        width: 18px;
        height: 6px;
        border-radius: 3px;
        cursor: ns-resize;
      }
      .inv-designer-app .canva-h-b {
        bottom: -4px;
        left: 50%;
        transform: translateX(-50%);
        width: 18px;
        height: 6px;
        border-radius: 3px;
        cursor: ns-resize;
      }
      .inv-designer-app .canva-h-l {
        left: -4px;
        top: 50%;
        transform: translateY(-50%);
        width: 6px;
        height: 18px;
        border-radius: 3px;
        cursor: ew-resize;
      }
      .inv-designer-app .canva-h-r {
        right: -4px;
        top: 50%;
        transform: translateY(-50%);
        width: 6px;
        height: 18px;
        border-radius: 3px;
        cursor: ew-resize;
      }

      .inv-designer-app .h-rot-line {
        position: absolute;
        bottom: -20px;
        left: 50%;
        width: 1.5px;
        height: 20px;
        background: #000000;
        transform: translateX(-50%);
        pointer-events: none;
        z-index: 11;
      }
      .inv-designer-app .h-rot {
        position: absolute;
        bottom: -36px;
        left: 50%;
        transform: translateX(-50%);
        width: 24px;
        height: 24px;
        background: #ffffff;
        border: 2px solid #000000;
        border-radius: 50%;
        cursor: grab;
        z-index: 16;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 8px rgba(0,0,0,0.2);
        transition: transform 0.1s ease, background 0.1s ease;
        user-select: none;
      }
      .inv-designer-app .h-rot:hover {
        background: #ede9fe;
        transform: translateX(-50%) scale(1.1);
      }
      .inv-designer-app .canva-rot-badge {
        position: absolute;
        bottom: -64px;
        left: 50%;
        transform: translateX(-50%);
        background: #111827;
        color: #ffffff;
        font-size: 11px;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: 4px;
        pointer-events: none;
        white-space: nowrap;
        z-index: 20;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      }
      .inv-designer-app .canva-rot-badge.hide {
        display: none;
      }
      .inv-designer-app .el table { width: 100%; border-collapse: collapse; }
      .inv-designer-app .el td, .inv-designer-app .el th { border-bottom: 1px solid #ccc; padding: 6px; text-align: left; }

      /* Microsoft Word / Google Docs style Table Column and Row Resizers */
      .inv-designer-app .table-resizers-container {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 25;
      }
      .inv-designer-app .el:not(.sel):not(:hover) .table-resizers-container {
        display: none;
      }
      .inv-designer-app .table-col-resizer {
        position: absolute;
        top: 0;
        bottom: 0;
        width: 10px;
        margin-left: -5px;
        cursor: col-resize;
        pointer-events: auto;
        z-index: 26;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .inv-designer-app .table-col-resizer .table-resizer-line {
        width: 2px;
        height: 100%;
        background: transparent;
        transition: background 0.15s ease, box-shadow 0.15s ease;
      }
      .inv-designer-app .table-col-resizer:hover .table-resizer-line,
      .inv-designer-app .table-col-resizer.active .table-resizer-line {
        background: #2563eb;
        box-shadow: 0 0 5px rgba(37,99,235,0.75);
      }
      .inv-designer-app .table-row-resizer {
        position: absolute;
        left: 0;
        right: 0;
        height: 10px;
        margin-top: -5px;
        cursor: row-resize;
        pointer-events: auto;
        z-index: 26;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .inv-designer-app .table-row-resizer .table-resizer-line {
        height: 2px;
        width: 100%;
        background: transparent;
        transition: background 0.15s ease, box-shadow 0.15s ease;
      }
      .inv-designer-app .table-row-resizer:hover .table-resizer-line,
      .inv-designer-app .table-row-resizer.active .table-resizer-line {
        background: #2563eb;
        box-shadow: 0 0 5px rgba(37,99,235,0.75);
      }
      .inv-designer-app .table-resize-badge {
        position: absolute;
        padding: 3px 8px;
        background: #0f172a;
        color: #f8fafc;
        font-size: 10.5px;
        font-weight: 700;
        border-radius: 4px;
        pointer-events: none;
        white-space: nowrap;
        box-shadow: 0 4px 10px rgba(0,0,0,0.35);
        border: 1px solid rgba(255,255,255,0.15);
        z-index: 35;
        letter-spacing: 0.3px;
      }
      .inv-designer-app .table-resizer-guideline {
        position: absolute;
        pointer-events: none;
        z-index: 34;
        background: #2563eb;
        box-shadow: 0 0 6px rgba(37,99,235,0.8);
      }
      
      #toast { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); background: #111827; color: #fff; padding: 9px 18px; border-radius: 8px; opacity: 0; transition: opacity .25s ease; pointer-events: none; z-index: 99999; box-shadow: 0 8px 24px rgba(0,0,0,0.35); font-weight: 500; }
      
      @media (max-width: 760px) {
        .inv-designer-app #panel { position: absolute; left: 68px; top: 0; bottom: 0; z-index: 30; width: 250px; box-shadow: 4px 0 20px #0005; }
      }
      
      @media print {
        .erp-shell > *:not(.erp-main-wrapper),
        #top-header-container,
        #sidebar-container,
        .inv-designer-app .top,
        .inv-designer-app .ctx,
        .inv-designer-app .rail,
        .inv-designer-app #panel,
        #toast {
          display: none !important;
        }
        body, .erp-shell, .erp-main-wrapper, .erp-viewport, .inv-designer-app, .inv-designer-app .main, .inv-designer-app #area {
          display: block !important;
          padding: 0 !important;
          margin: 0 !important;
          overflow: visible !important;
          height: auto !important;
          background: transparent !important;
          box-shadow: none !important;
          border: none !important;
        }
        .inv-designer-app #wrap { transform: none !important; width: auto !important; height: auto !important; }
        .inv-designer-app #page { transform: none !important; box-shadow: none !important; margin: 0 auto !important; }
        .inv-designer-app .canva-controls,
        .inv-designer-app .el.sel .canva-controls,
        .inv-designer-app .table-resizers-container,
        .inv-designer-app .h { display: none !important; }
        @page { size: A4; margin: 0; }
      }
    </style>

    <div class="inv-designer-app">
      <!-- Top Bar -->
      <div class="top">
        <button id="beta-back-btn" title="Back">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"></polyline></svg>
          Back
        </button>
        <b>${ICONS.fileText} <span style="font-weight:700;">Canva Studio</span> <span style="font-size:10px;font-weight:800;background:rgba(255,255,255,0.18);padding:2px 7px;border-radius:999px;letter-spacing:0.5px;">PRO</span></b>
        <span id="beta-cloud-badge" style="font-size:10.5px;font-weight:700;display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:999px;background:rgba(16,185,129,0.15);color:#10b981;border:1px solid rgba(16,185,129,0.35);transition:all 0.25s ease;" title="All designs and templates are continuously synced to Firebase Cloud">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>
          <span>Cloud Synced</span>
        </span>
        <div id="beta-current-template-pill" style="font-size:11px;font-weight:700;display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:6px;background:rgba(0,0,0,0.22);color:#c084fc;border:1px solid rgba(168,85,247,0.45);max-width:280px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="Currently editing this template">
          <span style="opacity:0.75;font-weight:500;font-size:9.5px;text-transform:uppercase;letter-spacing:0.5px;color:#cbd5e1;">Editing:</span>
          <span id="beta-current-template-name" style="font-weight:800;color:#ffffff;overflow:hidden;text-overflow:ellipsis;">Official Authentic A4 Print</span>
        </div>
        <button id="btn-create-new-tpl-top" style="background:linear-gradient(135deg, #10b981 0%, #059669 100%);color:#ffffff;border:none;box-shadow:0 2px 8px rgba(16,185,129,0.35);padding:6px 12px;border-radius:6px;font-weight:700;display:inline-flex;align-items:center;gap:5px;cursor:pointer;transition:all 0.15s ease;" title="Create a brand new custom template with unique design">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          <span>New Template</span>
        </button>
        <button id="btn-undo" onclick="undo()" title="Undo (Ctrl+Z)" style="opacity:0.38;cursor:not-allowed;transition:opacity 0.2s ease;">${ICONS.undo}<span>Undo</span></button>
        <button id="btn-redo" onclick="redo()" title="Redo (Ctrl+Y)" style="opacity:0.38;cursor:not-allowed;transition:opacity 0.2s ease;">${ICONS.redo}<span>Redo</span></button>
        <button onclick="zoom(-.1)" title="Zoom Out">−</button>
        <span id="zl" style="font-size:12px;font-weight:700;padding:0 4px;">100%</span>
        <button onclick="zoom(.1)" title="Zoom In">+</button>
        <button id="btn-fullscreen" title="Toggle Full Screen">${ICONS.fullscreen}<span>Full Screen</span></button>
        <button id="btn-ref-guide" style="background:rgba(0,0,0,0.22);color:#e2e8f0;border:1px solid rgba(167,139,250,0.5);padding:6px 12px;border-radius:6px;font-weight:700;display:inline-flex;align-items:center;gap:6px;cursor:pointer;" title="Upload approved image blueprint to trace & perfectly align elements"><span>Blueprint Guide</span></button>
        <button id="btn-preview-official-html" style="background:rgba(29,79,214,0.18);color:#60a5fa;border:1px solid rgba(96,165,250,0.4);padding:6px 12px;border-radius:6px;font-weight:700;display:inline-flex;align-items:center;gap:6px;cursor:pointer;" title="Preview exact A4 HTML document with live database connections">${ICONS.fileText}<span>Official HTML</span></button>
        <button id="btn-load-official-tpl" style="background:rgba(200,22,29,0.18);color:#f87171;border:1px solid rgba(239,68,68,0.4);padding:6px 12px;border-radius:6px;font-weight:700;display:inline-flex;align-items:center;gap:6px;cursor:pointer;" title="Load Authentic Official A4 Template to Canvas">${ICONS.design}<span>Official Template</span></button>
        <button id="canva-top-print-btn" class="w">${ICONS.print}<span>Print / Save PDF</span></button>
        <button id="btn-save-apply" style="background:#000000;color:#fff;font-weight:700;border:none;box-shadow:0 2px 10px rgba(0,0,0,0.4);padding:6px 14px;border-radius:6px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;" title="Save & Apply to System (All Invoices & POS)">${ICONS.save}<span>Save & Apply</span></button>
      </div>

      <!-- Property Toolbar -->
      <div class="ctx">
        <div class="g">
          <select id="ff" onchange="up('font',this.value)" title="Font Family">
            <option>Helvetica, Arial, sans-serif</option>
            <option>Arial, sans-serif</option>
            <option>Inter, sans-serif</option>
            <option>Roboto, sans-serif</option>
            <option>Poppins, sans-serif</option>
            <option>Montserrat, sans-serif</option>
            <option>Cambria, Georgia, serif</option>
            <option>Georgia, serif</option>
            <option>'Times New Roman', serif</option>
            <option>'Courier New', monospace</option>
            <option>Verdana, sans-serif</option>
            <option>'Trebuchet MS', sans-serif</option>
            <option>Impact, sans-serif</option>
          </select>
          <button id="btn-fs-down" onclick="changeFontSize(-1)" title="Decrease font size (A−)">A−</button>
          <input type="number" id="sz" min="6" max="200" onchange="up('size',+this.value)" title="Font size">
          <button id="btn-fs-up" onclick="changeFontSize(1)" title="Increase font size (A+)">A+</button>
        </div>
        <div class="g">
          <button id="bB" onclick="tg('bold')" title="Bold (Ctrl+B)"><b>B</b></button>
          <button id="bI" onclick="tg('it')" title="Italic (Ctrl+I)"><i>I</i></button>
          <button id="bU" onclick="tg('ul')" title="Underline (Ctrl+U)"><u>U</u></button>
          <button id="bCaseUpper" onclick="toggleCase('uppercase')" title="UPPERCASE (All Caps)" style="font-weight:800;font-size:11px;padding:0 5px;letter-spacing:0.5px;">AA</button>
          <button id="bCaseLower" onclick="toggleCase('lowercase')" title="lowercase" style="font-weight:600;font-size:11px;padding:0 5px;">aa</button>
          <button id="bCaseCap" onclick="toggleCase('capitalize')" title="Capitalize Each Word" style="font-weight:700;font-size:11px;padding:0 5px;">Aa</button>
          <button id="bAlLeft" onclick="up('al','left')" title="Align text left">${ICONS.alignLeft}</button>
          <button id="bAlCenter" onclick="up('al','center')" title="Align text center">${ICONS.alignCenter}</button>
          <button id="bAlRight" onclick="up('al','right')" title="Align text right">${ICONS.alignRight}</button>
          <button id="bAlJustify" onclick="up('al','justify')" title="Align text justify">${ICONS.alignJustify}</button>
        </div>
        <div class="g" style="position:relative;">
          <!-- Text Spacing Controls -->
          <button id="btn-lsp-down" onclick="changeLetterSpacing(-0.5)" title="Decrease Space Between Text (Letter Spacing)" style="font-weight:800;font-size:11px;padding:0 5px;font-family:monospace;" aria-label="Decrease space between text">T←</button>
          <button id="btn-text-spacing" onclick="toggleSpacingPopup()" title="Spacing: Adjust Letter & Line Space" style="display:inline-flex;align-items:center;gap:4px;padding:0 7px;font-size:11px;font-weight:700;">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="7 8 3 12 7 16"></polyline>
              <polyline points="17 8 21 12 17 16"></polyline>
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="12" y1="4" x2="12" y2="8"></line>
              <line x1="12" y1="16" x2="12" y2="20"></line>
            </svg>
            <span>Spacing</span>
          </button>
          <button id="btn-lsp-up" onclick="changeLetterSpacing(0.5)" title="Increase Space Between Text (Letter Spacing)" style="font-weight:800;font-size:11px;padding:0 5px;font-family:monospace;" aria-label="Increase space between text">→T</button>

          <!-- Canva Pro Interactive Spacing Popover -->
          <div id="canva-spacing-popover" class="canva-spacing-popover hide">
            <div class="popover-header">
              <span class="popover-title">Text Spacing</span>
              <button class="popover-close" onclick="closeSpacingPopup()">Close</button>
            </div>

            <!-- Letter Spacing (Character Spacing) -->
            <div class="spacing-row">
              <div class="spacing-header">
                <span>Letter Spacing (Space between letters)</span>
                <span class="spacing-val" id="popover-lsp-val">0 px</span>
              </div>
              <div class="spacing-controls">
                <button class="pb spacing-btn" onclick="changeLetterSpacing(-0.5)" title="Decrease Letter Spacing">−</button>
                <input type="range" id="popover-lsp-slider" min="-3" max="30" step="0.5" value="0" oninput="setLetterSpacingFromSlider(this.value)">
                <button class="pb spacing-btn" onclick="changeLetterSpacing(0.5)" title="Increase Letter Spacing">+</button>
              </div>
              <div style="display:flex;gap:4px;margin-top:2px;">
                <button class="pb" style="flex:1;margin:0;padding:2px 4px;font-size:9.5px;" onclick="up('ls',0);syncSpacingUi();">Reset (0)</button>
                <button class="pb" style="flex:1;margin:0;padding:2px 4px;font-size:9.5px;" onclick="up('ls',1.5);syncSpacingUi();">+1.5px</button>
                <button class="pb" style="flex:1;margin:0;padding:2px 4px;font-size:9.5px;" onclick="up('ls',3);syncSpacingUi();">+3px</button>
                <button class="pb" style="flex:1;margin:0;padding:2px 4px;font-size:9.5px;" onclick="up('ls',6);syncSpacingUi();">+6px</button>
              </div>
            </div>

            <!-- Line Spacing (Line Height) -->
            <div class="spacing-row" style="margin-top:4px;">
              <div class="spacing-header">
                <span>Line Spacing (Space between lines)</span>
                <span class="spacing-val" id="popover-lh-val">1.35</span>
              </div>
              <div class="spacing-controls">
                <button class="pb spacing-btn" onclick="changeLineHeight(-0.05)" title="Decrease Line Spacing">−</button>
                <input type="range" id="popover-lh-slider" min="0.8" max="2.8" step="0.05" value="1.35" oninput="setLineHeightFromSlider(this.value)">
                <button class="pb spacing-btn" onclick="changeLineHeight(0.05)" title="Increase Line Spacing">+</button>
              </div>
              <div style="display:flex;gap:4px;margin-top:2px;">
                <button class="pb" style="flex:1;margin:0;padding:2px 4px;font-size:9.5px;" onclick="up('lh',1.1);syncSpacingUi();">Compact (1.1)</button>
                <button class="pb" style="flex:1;margin:0;padding:2px 4px;font-size:9.5px;" onclick="up('lh',1.35);syncSpacingUi();">Normal (1.35)</button>
                <button class="pb" style="flex:1;margin:0;padding:2px 4px;font-size:9.5px;" onclick="up('lh',1.7);syncSpacingUi();">Relaxed (1.7)</button>
              </div>
            </div>
          </div>
        </div>
        <div class="g" style="position:relative;">
          <!-- Canva Pro Text Color Badge -->
          <button id="btn-text-color" class="color-badge-btn" title="Text Color" onclick="toggleColorPopup('color')">
            <span style="font-weight:900;font-size:15px;line-height:1;display:inline-block;border-bottom:3.5px solid #111111;padding-bottom:1px;" id="text-color-preview-bar">A</span>
            <small style="font-weight:700;">Text</small>
          </button>

          <!-- Canva Pro Fill Color Badge -->
          <button id="btn-fill-color" class="color-badge-btn" title="Fill Color" onclick="toggleColorPopup('fill')">
            <span class="color-preview-chip" id="fill-color-preview" style="background:#1e40af;"></span>
            <small style="font-weight:700;">Fill</small>
          </button>
          <button onclick="up('fill','')" title="No fill / Transparent">∅</button>

          <!-- Border Color & Width -->
          <small style="margin-left:4px;">Border</small>
          <input type="color" id="cb" oninput="up('bc',this.value)" style="width:26px;height:26px;padding:0;border:1px solid var(--bd);border-radius:4px;cursor:pointer;">
          <input type="number" id="bw" min="0" max="30" onchange="up('bw',+this.value)" title="Border width" style="width:40px;height:26px;">

          <!-- Hidden fallbacks for legacy/programmatic compatibility -->
          <input type="color" id="cc" style="display:none;" oninput="up('color',this.value)">
          <input type="color" id="cf" style="display:none;" oninput="up('fill',this.value)">

          <!-- Canva Pro Interactive Color Popover -->
          <div id="canva-color-popover" class="canva-color-popover hide">
            <div class="popover-header">
              <span class="popover-title" id="popover-color-title">Text Color</span>
              <button class="popover-close" onclick="closeColorPopup()">Close</button>
            </div>
            
            <!-- Custom Color Trigger -->
            <div class="custom-color-row" onclick="openNativeColorPicker()">
              <div class="rainbow-gradient-icon">${ICONS.plus}</div>
              <div style="flex:1;">
                <div style="font-size:11px;font-weight:700;color:var(--tx);">Add a custom color</div>
                <div style="font-size:10px;color:var(--mu);font-family:monospace;" id="custom-hex-label">#000000</div>
              </div>
              <input type="color" id="hidden-native-color-picker" style="opacity:0;position:absolute;width:1px;height:1px;pointer-events:none;">
            </div>

            <!-- Document Colors -->
            <div class="color-section-label">Document Colors</div>
            <div class="swatches-grid" id="document-colors-grid"></div>

            <!-- Default Palette -->
            <div class="color-section-label">Default Palette</div>
            <div class="swatches-grid" id="default-colors-grid"></div>
          </div>
        </div>
        <div class="g">
          <small>Radius</small><input type="number" id="rd" min="0" max="300" onchange="up('r',+this.value)">
          <small>Opacity</small><input type="range" id="op" min=".1" max="1" step=".1" oninput="up('op',+this.value)">
          <small style="margin-left:4px;">Rotate</small>
          <input type="number" id="rot" min="0" max="360" onchange="up('rot',+this.value)" style="width:46px;height:26px;" title="Rotate 0-360°">
          <button onclick="up('rot',(((E()[0]||{}).rot||0)+90)%360)" title="Rotate 90° clockwise" style="display:inline-flex;align-items:center;gap:3px;">${ICONS.rotateCw}<span>90°</span></button>
        </div>
        <div class="g">
          <small>Align</small>
          <button onclick="al('l')" title="Align Left">${ICONS.alignHLeft}</button>
          <button onclick="al('c')" title="Align Center H">${ICONS.alignHCenter}</button>
          <button onclick="al('r')" title="Align Right">${ICONS.alignHRight}</button>
          <button onclick="al('t')" title="Align Top">${ICONS.alignVTop}</button>
          <button onclick="al('m')" title="Align Middle V">${ICONS.alignVMiddle}</button>
          <button onclick="al('b')" title="Align Bottom">${ICONS.alignVBottom}</button>
        </div>
        <div class="g">
          <button onclick="ord(1)" title="Bring forward" style="display:inline-flex;align-items:center;gap:3px;">${ICONS.up}<span>Fwd</span></button>
          <button onclick="ord(-1)" title="Send backward" style="display:inline-flex;align-items:center;gap:3px;">${ICONS.down}<span>Back</span></button>
        </div>
        <div class="g">
          <button onclick="group()" title="Group (Ctrl+G)">Group</button>
          <button onclick="ungroup()">Ungroup</button>
          <button id="bL" onclick="tg('lock')" title="Lock / Unlock">${ICONS.lock}</button>
        </div>
        <div class="g">
          <button onclick="dup()" title="Duplicate (Ctrl+D)">${ICONS.clone}</button>
          <button onclick="del()" title="Delete">${ICONS.trash}</button>
          <button onclick="addRow()" title="Add Table Row" style="display:inline-flex;align-items:center;gap:3px;">${ICONS.plus}<span>Row</span></button>
          <button onclick="calc()" title="Recalculate Totals" style="display:inline-flex;align-items:center;gap:3px;">${ICONS.sigma}<span>Totals</span></button>
        </div>
      </div>

      <!-- Main Workspace -->
      <div class="main">
        <nav class="rail" id="rail"></nav>
        <aside id="panel"></aside>
        <div id="area">
          <div id="wrap">
            <div id="page"></div>
          </div>
        </div>
      </div>

      <input type="file" id="f" accept="image/*" hidden>
      <div id="toast"></div>

      <!-- In-App Dialog Modal for Confirmation / Renaming / Saving -->
      <div id="customizer-modal-overlay" class="customizer-modal-overlay hide">
        <div class="customizer-modal-card">
          <div class="customizer-modal-header">
            <h3 id="customizer-modal-title">Confirm</h3>
            <button class="customizer-modal-close" id="customizer-modal-close-btn">Close</button>
          </div>
          <div class="customizer-modal-body" id="customizer-modal-body"></div>
          <div class="customizer-modal-footer">
            <button class="customizer-modal-btn" id="customizer-modal-cancel-btn">Cancel</button>
            <button class="customizer-modal-btn btn-confirm" id="customizer-modal-confirm-btn">Confirm</button>
          </div>
        </div>
      </div>
    </div>
  `;

  // Back button handler
  const backBtn = container.querySelector('#beta-back-btn');
  if (backBtn) {
    backBtn.onclick = () => {
      if (window.history.length > 1) {
        window.history.back();
      } else if (typeof switchTab === 'function') {
        switchTab('purchase_history');
      } else {
        window.location.hash = '#/purchase_history';
      }
    };
  }

  const saveApplyBtn = container.querySelector('#btn-save-apply');
  if (saveApplyBtn) {
    saveApplyBtn.onclick = () => {
      if (typeof window.saveAndApplyToSystem === 'function') {
        window.saveAndApplyToSystem();
      }
    };
  }

  const canvaTopPrintBtn = container.querySelector('#canva-top-print-btn');
  if (canvaTopPrintBtn) {
    canvaTopPrintBtn.onclick = async () => {
      if (typeof window.snap === 'function') window.snap();
      try {
        const { executePrint } = await import('./InvoiceModal.js');
        const sampleOrder = {
          invoiceNumber: 'IN-TS-2026-00041',
          quotationNumber: 'QT-TS-2026-00041',
          orderNumber: 'ORD-2026-00041',
          date: '20/10/2026',
          customerName: 'Mr. Oshada Vishwanath',
          customerPhone: '0711116828',
          customerAddress: 'Hittetiya, Matara',
          items: [
            { name: 'CAT 6 Cables [M] 1M (305m Drum)', unitPrice: 240, qty: 1, warranty: '1 Year' },
            { name: 'CAT 6 Cables [G] 1M (Patch Cord)', unitPrice: 790, qty: 1, warranty: '1 Year' },
            { name: 'Network Point Cat6 Structured Cabling', unitPrice: 5500, qty: 1, warranty: '2 Years' },
            { name: '0.65 KVA UPS Power Backup Unit', unitPrice: 12800, qty: 1, warranty: '2 Years' },
            { name: 'Vehicle GPS System [HIGHEND] (06M Online)', unitPrice: 10990, qty: 1, warranty: '6 Months' }
          ],
          subtotal: 184630,
          total: 184630,
          paidAmount: 0,
          balance: 184630,
          discountAmount: 0,
          serviceCharges: 0
        };
        executePrint(sampleOrder, store, { canvasElements: els, isCustomizerPreview: true, templateId: currentTplName });
      } catch (err) {
        console.error('Print preview failed:', err);
        window.print();
      }
    };
  }

  const createNewBtnTop = container.querySelector('#btn-create-new-tpl-top');
  if (createNewBtnTop) {
    createNewBtnTop.onclick = () => {
      if (typeof window.createNewTemplateFlow === 'function') {
        window.createNewTemplateFlow();
      }
    };
  }

  const refGuideBtn = container.querySelector('#btn-ref-guide');
  if (refGuideBtn) {
    refGuideBtn.onclick = () => {
      if (typeof panel === 'function') panel('guide', true);
    };
  }

  // ==========================================================================
  // INVOICE DESIGNER ENGINE
  // ==========================================================================
  const $ = (i) => document.getElementById(i);
  const page = $('page');
  let els = [];
  let sel = new Set();
  let uid = 1;
  let S = 1;
  let Z = 1;
  let H = [];
  let HI = -1;
  let ups = [];
  let referenceGuideUrl = localStorage.getItem('canva-reference-guide-url') || '';
  let referenceGuideOpacity = parseFloat(localStorage.getItem('canva-reference-guide-op') || '0.40');
  let referenceGuideVisible = localStorage.getItem('canva-reference-guide-vis') !== 'false';
  let referenceGuideLayer = localStorage.getItem('canva-reference-guide-layer') || 'overlay';

  function updateBlueprintGuideDom() {
    if (!page) return;
    let guideLayer = document.getElementById('canva-blueprint-guide-layer');
    if (!guideLayer) {
      guideLayer = document.createElement('div');
      guideLayer.id = 'canva-blueprint-guide-layer';
      page.appendChild(guideLayer);
    }
    const isShown = Boolean(referenceGuideUrl && referenceGuideVisible);
    guideLayer.style.cssText = `
      position: absolute;
      left: 0;
      top: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      display: ${isShown ? 'block' : 'none'};
      opacity: ${referenceGuideOpacity};
      z-index: ${referenceGuideLayer === 'underlay' ? '1' : '8500'};
    `;
    let img = guideLayer.querySelector('img');
    if (!img) {
      img = document.createElement('img');
      img.id = 'canva-blueprint-guide-img';
      img.style.cssText = 'width:100%;height:100%;object-fit:fill;display:block;pointer-events:none;';
      guideLayer.appendChild(img);
    }
    if (img.src !== referenceGuideUrl) {
      img.src = referenceGuideUrl || '';
    }
  }

  const E = () => els.filter((e) => sel.has(e.id));
  const toast = (m) => {
    const t = $('toast');
    if (!t) return;
    t.textContent = m;
    t.style.opacity = '1';
    setTimeout(() => {
      if (t) t.style.opacity = '0';
    }, 1800);
  };

  let _betaCloudSaveTimer = null;

  // ==========================================================================
  // REAL-TIME LIVE SYNC (dedicated tiny RTDB channels, millisecond propagation)
  // ==========================================================================
  const LIVE_CLIENT_ID = 'c' + Math.random().toString(36).slice(2) + Date.now().toString(36);
  let liveReady = false;
  let lastLiveDesignT = 0;
  let lastLocalEditT = 0;
  let _liveDesignTimer = null;
  let _liveTplTimer = null;
  let liveUnsubs = [];
  const liveNs = () => (store && typeof store.getDbNamespace === 'function' ? store.getDbNamespace() : 'erp_data');
  const PROTECTED_TPL = ['TECH TRIBE OFFICIAL (Final)', 'TECH TRIBE OFFICIAL', 'Official Authentic A4 Print', 'Official A4 Print', 'Official A4 Print (Authentic)', 'sample'];

  function livePublishDesign() {
    liveReady = true;
    lastLocalEditT = Date.now();
    try {
      localStorage.setItem('inv-live-lastedit', String(lastLocalEditT));
      const s = JSON.stringify(els);
      localStorage.setItem('inv-design', s);
      localStorage.setItem('inv-design-tpl', currentTplName || 'sample');
      localStorage.setItem('inv-design-time', String(lastLocalEditT));
    } catch (_) {}

    // Immediate in-memory sync to store (0ms latency for print modal & tab navigation)
    if (store?.settings) {
      store.settings.activeBetaDesign = els;
      store.settings.activeBetaTemplate = currentTplName || 'sample';
      store.settings.activeBetaDesignUpdatedAt = lastLocalEditT;
      if (!store.settings.invoiceCustomizer) store.settings.invoiceCustomizer = {};
      store.settings.invoiceCustomizer.canvasElements = els;
      if (!store.settings.betaInvoiceTemplates) store.settings.betaInvoiceTemplates = {};
      if (currentTplName) {
        store.settings.betaInvoiceTemplates[currentTplName] = els;
        const isOfficial = !currentTplName.toLowerCase().includes('copy') && (
          currentTplName === 'Official Authentic A4 Print' ||
          currentTplName === 'Official A4 Print' ||
          currentTplName === 'Official A4 Print (Authentic)' ||
          currentTplName === 'TECH TRIBE OFFICIAL (Final)' ||
          currentTplName === 'TECH TRIBE OFFICIAL' ||
          currentTplName === 'sample' ||
          currentTplName === 'Sample'
        );
        if (isOfficial) {
          store.settings.betaInvoiceTemplates['Official Authentic A4 Print'] = els;
          store.settings.betaInvoiceTemplates['TECH TRIBE OFFICIAL (Final)'] = els;
          store.settings.betaInvoiceTemplates['TECH TRIBE OFFICIAL'] = els;
          store.settings.betaInvoiceTemplates['sample'] = els;
        }
      }
    }

    // Trailing realtime publisher (25ms): ensures the resting edit state is broadcast instantly
    if (_liveDesignTimer) clearTimeout(_liveDesignTimer);
    _liveDesignTimer = setTimeout(() => {
      _liveDesignTimer = null;
      const t = Date.now();
      lastLiveDesignT = t;
      publishLive(liveNs(), 'beta_design', {
        by: LIVE_CLIENT_ID,
        t,
        updatedAt: t,
        _t: t,
        tpl: currentTplName || 'sample',
        design: els
      });
    }, 25);
  }

  function livePublishTemplates() {
    liveReady = true;
    if (_liveTplTimer) clearTimeout(_liveTplTimer);
    _liveTplTimer = setTimeout(() => {
      _liveTplTimer = null;
      const list = Object.keys(customTemplates || {})
        .filter((n) => !PROTECTED_TPL.includes(n) && !(store?.isTemplateDeleted && store.isTemplateDeleted(n)))
        .map((n) => ({ name: n, els: customTemplates[n] }));
      publishLive(liveNs(), 'beta_templates', { by: LIVE_CLIENT_ID, t: Date.now(), updatedAt: Date.now(), _t: Date.now(), list });
    }, 40);
  }

  function liveApplyDesign(v) {
    if (!v || v.by === LIVE_CLIENT_ID || !Array.isArray(v.design) || v.design.length === 0) return;
    const msgTime = Number(v.t || v.updatedAt || v._t || 0);
    if (msgTime && msgTime <= lastLiveDesignT) return;
    // Don't yank canvas if user is actively editing within the last 5 seconds
    if (Date.now() - lastLocalEditT < 5000) {
      setTimeout(() => liveApplyDesign(v), 250);
      return;
    }
    // Strictly ignore broadcast design if it is for a different template
    if (v.tpl && v.tpl !== currentTplName) return;
    lastLiveDesignT = msgTime || Date.now();
    if (JSON.stringify(v.design) === JSON.stringify(els)) return;

    els = JSON.parse(JSON.stringify(v.design));
    uid = Math.max(1000, ...els.map((e) => +e.id || 0)) + 1;
    try {
      const s = JSON.stringify(els);
      localStorage.setItem('inv-design', s);
      localStorage.setItem('inv-design-tpl', currentTplName || 'sample');
      localStorage.setItem('inv-design-time', String(lastLiveDesignT));
      if (currentTplName && !PROTECTED_TPL.includes(currentTplName)) {
        customTemplates[currentTplName] = JSON.parse(s);
        TPL[currentTplName] = () => JSON.parse(JSON.stringify(customTemplates[currentTplName]));
        localStorage.setItem('inv-custom-templates', JSON.stringify(customTemplates));
      }
    } catch (_) {}
    if (store?.settings) {
      store.settings.activeBetaDesign = JSON.parse(JSON.stringify(els));
      store.settings.activeBetaTemplate = currentTplName || 'sample';
      store.settings.activeBetaDesignUpdatedAt = lastLiveDesignT;
      if (!store.settings.invoiceCustomizer) store.settings.invoiceCustomizer = {};
      store.settings.invoiceCustomizer.canvasElements = store.settings.activeBetaDesign;
      if (store.settings.betaInvoiceTemplates && currentTplName && !PROTECTED_TPL.includes(currentTplName)) {
        store.settings.betaInvoiceTemplates[currentTplName] = JSON.parse(JSON.stringify(els));
      }
    }
    sel.clear();
    render();
    H = H.slice(0, HI + 1);
    H.push(JSON.stringify(els));
    HI = H.length - 1;
    updateHistoryUI();
    if (AP === 'tpl') renderTplPanel();
    updateCloudSyncBadge(true, 'Live Synced');
  }

  function liveApplyTemplates(v) {
    if (!v || v.by === LIVE_CLIENT_ID || !Array.isArray(v.list)) return;
    let changed = false;
    v.list.forEach((it) => {
      if (!it || !it.name || !Array.isArray(it.els) || it.els.length === 0) return;
      if (PROTECTED_TPL.includes(it.name)) return;
      if (store?.isTemplateDeleted && store.isTemplateDeleted(it.name)) return;
      if (JSON.stringify(customTemplates[it.name]) !== JSON.stringify(it.els)) {
        customTemplates[it.name] = JSON.parse(JSON.stringify(it.els));
        TPL[it.name] = () => JSON.parse(JSON.stringify(customTemplates[it.name]));
        changed = true;
      }
    });
    if (changed) {
      try { localStorage.setItem('inv-custom-templates', JSON.stringify(customTemplates)); } catch (_) {}
      if (store?.settings) store.settings.betaInvoiceTemplates = JSON.parse(JSON.stringify(customTemplates));
      if (AP === 'tpl') renderTplPanel();
    }
  }

  function startLiveSync() {
    liveReady = true;
    const ns = liveNs();
    liveUnsubs.push(subscribeLive(ns, 'beta_design', (v) => { liveApplyDesign(v); }));
    liveUnsubs.push(subscribeLive(ns, 'beta_templates', liveApplyTemplates));
  }

  // After a debounced persist, verify the real write result instead of assuming success
  function confirmCloudSave() {
    let tries = 0;
    const check = () => {
      tries++;
      if (store?.isSaving && tries < 12) return setTimeout(check, 200);
      if (store?.isCloudSynced === false || (store && !store._firebaseReady && tries >= 12)) {
        updateCloudSyncBadge('error', 'Cloud save FAILED – only saved on this browser');
      } else {
        updateCloudSyncBadge(true, 'Cloud Synced');
      }
    };
    setTimeout(check, 250);
  }

  function updateCloudSyncBadge(isSynced = true, text = 'Cloud Synced') {
    const b = $('beta-cloud-badge') || (container && container.querySelector('#beta-cloud-badge'));
    if (!b) return;
    if (isSynced === 'error') {
      b.style.background = 'rgba(239,68,68,0.15)';
      b.style.color = '#ef4444';
      b.style.borderColor = 'rgba(239,68,68,0.4)';
      b.innerHTML = `<span>${text}</span>`;
    } else if (isSynced) {
      b.style.background = 'rgba(16,185,129,0.15)';
      b.style.color = '#10b981';
      b.style.borderColor = 'rgba(16,185,129,0.35)';
      b.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg> <span>${text}</span>`;
    } else {
      b.style.background = 'rgba(245,158,11,0.15)';
      b.style.color = '#f59e0b';
      b.style.borderColor = 'rgba(245,158,11,0.35)';
      b.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg> <span>Saving to Cloud...</span>`;
    }
  }

  function updateHistoryUI() {
    const btnUndo = $('btn-undo') || (container && container.querySelector('#btn-undo'));
    const btnRedo = $('btn-redo') || (container && container.querySelector('#btn-redo'));
    const canUndo = HI > 0;
    const canRedo = HI < H.length - 1;

    if (btnUndo) {
      btnUndo.disabled = !canUndo;
      btnUndo.style.opacity = canUndo ? '1' : '0.38';
      btnUndo.style.cursor = canUndo ? 'pointer' : 'not-allowed';
      btnUndo.title = canUndo ? `Undo (Ctrl+Z) - ${HI} step${HI > 1 ? 's' : ''} available` : 'Undo (Ctrl+Z) - Nothing to undo';
    }
    if (btnRedo) {
      btnRedo.disabled = !canRedo;
      btnRedo.style.opacity = canRedo ? '1' : '0.38';
      btnRedo.style.cursor = canRedo ? 'pointer' : 'not-allowed';
      const stepsAhead = (H.length - 1) - HI;
      btnRedo.title = canRedo ? `Redo (Ctrl+Y) - ${stepsAhead} step${stepsAhead > 1 ? 's' : ''} available` : 'Redo (Ctrl+Y) - Nothing to redo';
    }
  }

  function snap() {
    const s = JSON.stringify(els);
    if (H[HI] === s) {
      updateHistoryUI();
      return;
    }
    H = H.slice(0, HI + 1);
    H.push(s);
    HI = H.length - 1;
    if (H.length > 80) {
      H.shift();
      HI--;
    }
    const now = Date.now();
    lastLocalEditT = now;
    try {
      localStorage.setItem('inv-design', s);
      localStorage.setItem('inv-design-tpl', currentTplName || 'sample');
      localStorage.setItem('inv-design-time', String(now));
      if (typeof customTemplates === 'object' && customTemplates && currentTplName) {
        customTemplates[currentTplName] = JSON.parse(s);
        const cleanName = currentTplName.replace(/[.#$\[\]\/]/g, '_');
        if (cleanName !== currentTplName) {
          customTemplates[cleanName] = JSON.parse(s);
        }
        const isOfficial = !currentTplName.toLowerCase().includes('copy') && (
          currentTplName === 'Official Authentic A4 Print' ||
          currentTplName === 'Official A4 Print' ||
          currentTplName === 'Official A4 Print (Authentic)' ||
          currentTplName === 'TECH TRIBE OFFICIAL (Final)' ||
          currentTplName === 'TECH TRIBE OFFICIAL' ||
          currentTplName === 'sample' ||
          currentTplName === 'Sample'
        );
        if (isOfficial) {
          customTemplates['Official Authentic A4 Print'] = JSON.parse(s);
          customTemplates['TECH TRIBE OFFICIAL (Final)'] = JSON.parse(s);
          customTemplates['TECH TRIBE OFFICIAL'] = JSON.parse(s);
          customTemplates['sample'] = JSON.parse(s);
        }
        localStorage.setItem('inv-custom-templates', JSON.stringify(customTemplates));
      }
    } catch (_) {}
    if (store?.settings) {
      store.settings.activeBetaDesign = els;
      store.settings.activeBetaTemplate = currentTplName || 'sample';
      store.settings.activeBetaDesignUpdatedAt = now;
      if (!store.settings.invoiceCustomizer) store.settings.invoiceCustomizer = {};
      store.settings.invoiceCustomizer.canvasElements = els;
      if (!store.settings.betaInvoiceTemplates) store.settings.betaInvoiceTemplates = {};
      if (currentTplName) {
        store.settings.betaInvoiceTemplates[currentTplName] = JSON.parse(s);
        const cleanName = currentTplName.replace(/[.#$\[\]\/]/g, '_');
        if (cleanName !== currentTplName) {
          store.settings.betaInvoiceTemplates[cleanName] = JSON.parse(s);
        }
        const isOfficial = !currentTplName.toLowerCase().includes('copy') && (
          currentTplName === 'Official Authentic A4 Print' ||
          currentTplName === 'Official A4 Print' ||
          currentTplName === 'Official A4 Print (Authentic)' ||
          currentTplName === 'TECH TRIBE OFFICIAL (Final)' ||
          currentTplName === 'TECH TRIBE OFFICIAL' ||
          currentTplName === 'sample' ||
          currentTplName === 'Sample'
        );
        if (isOfficial) {
          store.settings.betaInvoiceTemplates['Official Authentic A4 Print'] = JSON.parse(s);
          store.settings.betaInvoiceTemplates['TECH TRIBE OFFICIAL (Final)'] = JSON.parse(s);
          store.settings.betaInvoiceTemplates['TECH TRIBE OFFICIAL'] = JSON.parse(s);
          store.settings.betaInvoiceTemplates['sample'] = JSON.parse(s);
        }
      }
      if (currentTplName && typeof store.markTemplateSaved === 'function') {
        store.markTemplateSaved(currentTplName);
      }
      if (typeof store.syncBetaTemplatesToCustomTemplates === 'function') {
        store.syncBetaTemplatesToCustomTemplates(false);
      }
      try {
        const sysId = store.activeSystem || 'solutions';
        localStorage.setItem(`tt_local_settings_${sysId}`, JSON.stringify(store.settings));
      } catch (_) {}

      // Auto-save to Firebase Cloud (debounced 180ms to batch continuous edits)
      updateCloudSyncBadge(false);
      clearTimeout(_betaCloudSaveTimer);
      _betaCloudSaveTimer = setTimeout(() => {
        if (typeof store.persist === 'function') {
          store.persist(false, 'Auto-save beta customizer canvas', false);
          confirmCloudSave();
        }
      }, 180);
    }
    livePublishDesign();
    livePublishTemplates();
    updateHistoryUI();
  }

  function undo() {
    if (typeof T !== 'undefined' && T) {
      clearTimeout(T);
      T = null;
      const currentJson = JSON.stringify(els);
      if (H[HI] !== currentJson) {
        H = H.slice(0, HI + 1);
        H.push(currentJson);
        HI = H.length - 1;
      }
    }
    if (HI > 0) {
      HI--;
      els = JSON.parse(H[HI]);
      sel.clear();
      render();
      const now = Date.now();
      try {
        localStorage.setItem('inv-design', H[HI]);
        localStorage.setItem('inv-design-tpl', currentTplName || 'sample');
        localStorage.setItem('inv-design-time', String(now));
        if (typeof customTemplates === 'object' && customTemplates && currentTplName) {
          customTemplates[currentTplName] = JSON.parse(H[HI]);
          localStorage.setItem('inv-custom-templates', JSON.stringify(customTemplates));
        }
      } catch (_) {}
      if (store?.settings) {
        store.settings.activeBetaDesign = els;
        store.settings.activeBetaTemplate = currentTplName || 'sample';
        store.settings.activeBetaDesignUpdatedAt = now;
        if (!store.settings.invoiceCustomizer) store.settings.invoiceCustomizer = {};
        store.settings.invoiceCustomizer.canvasElements = els;
        if (store.settings.betaInvoiceTemplates && currentTplName) {
          store.settings.betaInvoiceTemplates[currentTplName] = JSON.parse(H[HI]);
        }
        if (currentTplName && typeof store.markTemplateSaved === 'function') {
          store.markTemplateSaved(currentTplName);
        }
        if (typeof store.syncBetaTemplatesToCustomTemplates === 'function') {
          store.syncBetaTemplatesToCustomTemplates(false);
        }
        try {
          const sysId = store.activeSystem || 'solutions';
          localStorage.setItem(`tt_local_settings_${sysId}`, JSON.stringify(store.settings));
        } catch (_) {}
        updateCloudSyncBadge(false);
        livePublishDesign();
        clearTimeout(_betaCloudSaveTimer);
        _betaCloudSaveTimer = setTimeout(() => {
          if (typeof store.persist === 'function') {
            store.persist(false, 'Auto-save beta customizer (undo)', false);
            confirmCloudSave();
          }
        }, 180);
      }
      updateHistoryUI();
      if (typeof AP !== 'undefined') {
        if (AP === 'lyr') renderLayersPanel();
        if (AP === 'wm') renderWatermarkPanel();
        if (AP === 'ft') renderFooterPanel();
        if (AP === 'doc') renderDocSettingsPanel();
      }
      toast('Undo');
    } else {
      updateHistoryUI();
      toast('Nothing to undo');
    }
  }

  function redo() {
    if (typeof T !== 'undefined' && T) {
      clearTimeout(T);
      T = null;
    }
    if (HI < H.length - 1) {
      HI++;
      els = JSON.parse(H[HI]);
      sel.clear();
      render();
      const now = Date.now();
      try {
        localStorage.setItem('inv-design', H[HI]);
        localStorage.setItem('inv-design-tpl', currentTplName || 'sample');
        localStorage.setItem('inv-design-time', String(now));
        if (typeof customTemplates === 'object' && customTemplates && currentTplName) {
          customTemplates[currentTplName] = JSON.parse(H[HI]);
          localStorage.setItem('inv-custom-templates', JSON.stringify(customTemplates));
        }
      } catch (_) {}
      if (store?.settings) {
        store.settings.activeBetaDesign = els;
        store.settings.activeBetaTemplate = currentTplName || 'sample';
        store.settings.activeBetaDesignUpdatedAt = now;
        if (!store.settings.invoiceCustomizer) store.settings.invoiceCustomizer = {};
        store.settings.invoiceCustomizer.canvasElements = els;
        if (store.settings.betaInvoiceTemplates && currentTplName) {
          store.settings.betaInvoiceTemplates[currentTplName] = JSON.parse(H[HI]);
        }
        if (currentTplName && typeof store.markTemplateSaved === 'function') {
          store.markTemplateSaved(currentTplName);
        }
        if (typeof store.syncBetaTemplatesToCustomTemplates === 'function') {
          store.syncBetaTemplatesToCustomTemplates(false);
        }
        try {
          const sysId = store.activeSystem || 'solutions';
          localStorage.setItem(`tt_local_settings_${sysId}`, JSON.stringify(store.settings));
        } catch (_) {}
        updateCloudSyncBadge(false);
        livePublishDesign();
        clearTimeout(_betaCloudSaveTimer);
        _betaCloudSaveTimer = setTimeout(() => {
          if (typeof store.persist === 'function') {
            store.persist(false, 'Auto-save beta customizer (redo)', false);
            confirmCloudSave();
          }
        }, 180);
      }
      updateHistoryUI();
      if (typeof AP !== 'undefined') {
        if (AP === 'lyr') renderLayersPanel();
        if (AP === 'wm') renderWatermarkPanel();
        if (AP === 'ft') renderFooterPanel();
        if (AP === 'doc') renderDocSettingsPanel();
      }
      toast('Redo');
    } else {
      updateHistoryUI();
      toast('Nothing to redo');
    }
  }

  window.undo = undo;
  window.redo = redo;

  const PAPER_DIMENSIONS = {
    a4_portrait: { w: 794, h: 1123 },
    a4_landscape: { w: 1123, h: 794 },
    a5_portrait: { w: 559, h: 794 },
    a5_landscape: { w: 794, h: 559 },
    letter_portrait: { w: 816, h: 1056 },
    pos_80mm: { w: 302, h: 900 }
  };
  let currentPaperSize = store?.settings?.invoiceCustomizer?.paperSize || 'a4_portrait';

  function applyPaperSize(sizeKey) {
    if (!PAPER_DIMENSIONS[sizeKey]) sizeKey = 'a4_portrait';
    currentPaperSize = sizeKey;
    const dim = PAPER_DIMENSIONS[sizeKey];
    if (page) {
      page.style.width = dim.w + 'px';
      page.style.height = dim.h + 'px';
    }
    fit();
  }

  function fit() {
    const area = $('area');
    if (!area || !page) return;
    const dim = PAPER_DIMENSIONS[currentPaperSize] || { w: 794, h: 1123 };
    S = Math.min(1.5, (area.clientWidth - 48) / dim.w) * Z;
    page.style.transform = 'scale(' + S + ')';
    const w = $('wrap');
    if (w) {
      w.style.width = dim.w * S + 'px';
      w.style.height = dim.h * S + 'px';
    }
    const zl = $('zl');
    if (zl) zl.textContent = Math.round(S * 100) + '%';
  }

  function zoom(d) {
    Z = Math.max(0.4, Math.min(2.5, Z + d));
    fit();
  }

  function mk(t, o) {
    return Object.assign(
      {
        id: uid++,
        type: t,
        x: 60,
        y: 60,
        w: 200,
        h: 50,
        rot: 0,
        fill: '',
        color: '#111111',
        size: 16,
        bold: 0,
        it: 0,
        ul: 0,
        al: 'left',
        font: 'Helvetica, Arial, sans-serif',
        r: 0,
        op: 1,
        bw: 0,
        bc: '#111111',
        text: '',
        html: '',
        src: '',
        grayscale: 0,
        g: 0,
        lock: 0
      },
      o
    );
  }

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

  function build(e) {
    // Auto-migrate legacy gray text to solid black
    if (e.color === '#9aa0a6' || e.color === '#999999' || e.color === '#888888' || e.color === '#222222' || e.color === '#333333' || e.color === '#222' || e.color === '#333') {
      e.color = '#000000';
    }
    // Filter out stray background rect in meta number area to prevent 2 overlapping boxes
    if (e.type === 'rect' && e.x >= 20 && e.x <= 100 && e.y >= 200 && e.y <= 275 && e.w >= 200 && e.w <= 420) {
      const d = document.createElement('div');
      d.className = 'el hide';
      d.style.display = 'none';
      return d;
    }
    if (e.type === 'table' && e.html) {
      if (e.html.includes('#9aa0a6') || e.html.includes('#222') || e.html.includes('#333')) {
        e.html = e.html
          .replace(/#9aa0a6/g, '#000000')
          .replace(/color:\s*#222222/g, 'color:#000000')
          .replace(/color:\s*#222;/g, 'color:#000000;')
          .replace(/color:\s*#333333/g, 'color:#000000')
          .replace(/color:\s*#333;/g, 'color:#000000;');
      }
      // Auto-synchronize War. column, light blue header, and column widths across any table
      if (e.html && (e.html.includes('Unit Price') || e.html.includes('Description') || e.html.includes('<thead>') || e.html.includes('<thead'))) {
        try {
          const tempDiv = document.createElement('div');
          tempDiv.innerHTML = e.html;
          const thead = tempDiv.querySelector('thead');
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
            });
            const hasWarCol = ths.some(th => th.textContent.includes('War'));
            const unitIdx = ths.findIndex(th => th.textContent.includes('Unit Price'));
            if (!hasWarCol && unitIdx !== -1) {
              const warrTh = document.createElement('th');
              warrTh.setAttribute('style', 'width:8%;font-weight:900;font-size:8.5pt;color:#000000;text-align:center;padding:0 2px;vertical-align:middle;line-height:1.2;border:1px solid #93c5fd;background:#dbeafe;');
              warrTh.textContent = 'War.';
              ths[unitIdx].after(warrTh);
            }
            const trHead = thead.querySelector('tr');
            if (trHead) trHead.style.background = '#dbeafe';
            const tblFsz = formatElementFontSize(e, '9pt');
            const allThs = Array.from(thead.querySelectorAll('th'));
            allThs.forEach(th => {
              th.style.border = '1px solid #93c5fd';
              th.style.background = '#dbeafe';
              th.style.color = '#000000';
              th.style.fontWeight = '900';
              th.style.fontSize = tblFsz;
              th.style.verticalAlign = 'middle';
              th.style.lineHeight = '1.2';
              th.style.textAlign = 'center';
              const txt = th.textContent.trim();
              if (!e.customTableWidths && !th.style.width) {
                if (txt === 'No' || txt === '#') th.style.width = '5.5%';
                else if (txt.includes('Description')) th.style.width = '39%';
                else if (txt.includes('Unit Price')) th.style.width = '12%';
                else if (txt === 'War.' || txt === 'Warr' || txt.includes('Warranty')) { th.textContent = 'War.'; th.style.width = '8%'; }
                else if (txt.includes('Discount Amount') || txt.includes('Discount Price')) th.style.width = '14%';
                else if (txt.includes('Qty')) th.style.width = '7.5%';
                else if (txt.includes('Amount')) th.style.width = '14%';
              }
            });
            const trs = tempDiv.querySelectorAll('tbody tr');
            trs.forEach(tr => {
              const tds = Array.from(tr.querySelectorAll('td'));
              tds.forEach(td => {
                td.style.background = '#ffffff';
                td.style.border = '1px solid #c9d3e6';
                if (e.size) td.style.fontSize = tblFsz;
              });
              if (tds.length === 6) {
                const warrTd = document.createElement('td');
                warrTd.setAttribute('style', `border:1px solid #c9d3e6;padding:0 4px;height:23px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:${tblFsz};color:#000000;text-align:center;background:#ffffff;`);
                const descText = tds[1]?.textContent || '';
                warrTd.textContent = formatShortWarranty('', descText);
                tds[2].after(warrTd);
              }
            });
            e.html = tempDiv.innerHTML;
          }
        } catch (_) {}
      }
    }
    const d = document.createElement('div');
    d.className = 'el';
    const s = d.style;
    const rot = e.rot || 0;
    const effectiveFsz = formatElementFontSize(e, '14px');
    const txtAlign = e.al || 'left';
    const txtTransform = e.tt || 'none';
    const letterSpace = (e.ls !== undefined && e.ls !== 'normal' && e.ls !== '') ? (typeof e.ls === 'number' ? `${e.ls}px` : (String(e.ls).endsWith('px') ? e.ls : `${e.ls}px`)) : 'normal';
    const lineHt = (e.lh !== undefined && e.lh !== 'normal' && e.lh !== '') ? String(e.lh) : 'normal';
    s.cssText = `left:${e.x}px;top:${e.y}px;width:${e.w}px;height:${e.h}px;background:${e.fill || 'transparent'};color:${e.color};font-size:${effectiveFsz};font-weight:${e.bold ? 700 : 400};font-style:${e.it ? 'italic' : 'normal'};text-decoration:${e.ul ? 'underline' : 'none'};text-align:${txtAlign};text-transform:${txtTransform};letter-spacing:${letterSpace};line-height:${lineHt};font-family:${e.font};opacity:${e.op};border-radius:${e.type === 'circle' ? '50%' : e.r + 'px'};border:${e.bw ? e.bw + 'px solid ' + e.bc : '0'};transform:rotate(${rot}deg);transform-origin:center center;`;
    if (CP[e.type]) s.clipPath = CP[e.type];

    // Keep watermark on top layer across all elements (tables, boxes, text)
    const isWatermarkElem = e.isWatermark || e.id === 'inv-watermark' || (e.type === 'img' && e.src && (e.src.includes('watermark') || (store?.settings?.watermarkUrl && e.src === store.settings.watermarkUrl)));
    if (isWatermarkElem) {
      s.zIndex = '999';
      if (!sel.has(e.id)) {
        s.pointerEvents = 'none';
      }
    }

    // Totals Box coral styling (compact, no extra empty space, height 56px)
    const isTotalsBoxRect = e.type === 'rect' && e.y >= 675 && e.y <= 780 && e.x <= 50 && e.w >= 280 && e.w <= 320;
    if (isTotalsBoxRect) {
      if (!e.fill) s.background = '#fca5a5';
      if (!e.bc) s.border = '1.4px solid #ef4444';
      if (!e.r) s.borderRadius = '14px';
    }

    // Grand Total Blue Pill Rect styling
    const isGrandTotalPillRect = e.type === 'rect' && e.y >= 715 && e.y <= 770 && e.x >= 350 && e.w >= 300;
    if (isGrandTotalPillRect) {
      if (!e.fill) s.background = '#93c5fd';
      if (!e.r) s.borderRadius = '22px';
      s.border = '0';
    }

    const c = document.createElement('div');
    c.className = 'c';
    if (e.type === 'text') {
      c.style.textAlign = txtAlign;
      const isTotalsLabel = (e.x <= 100 && e.y >= 680 && e.y <= 850 && ((e.text || '').includes('Advance Payment') || (e.text || '').includes('Balance Payment') || (e.text || '').includes('INVOICE TOTAL')));
      const isTotalsAmount = (e.x >= 120 && e.x <= 300 && e.y >= 680 && e.y <= 850 && /^[0-9,.\s\n]+$/.test(((e.text || '')).trim()));
      const isGrandTotalLabel = (e.x >= 320 && e.y >= 710 && e.y <= 760 && ((e.text || '').includes('TOTAL (LKR)') || (e.text || '').includes('INVOICE TOTAL')));
      const isGrandTotalAmount = (e.x >= 550 && e.y >= 710 && e.y <= 760 && /^[0-9,.]+$/.test(((e.text || '')).trim()));
      const isBankLines = (e.y >= 750 && e.x <= 450) && ((e.text || '').includes('Bank') || (e.text || '').includes('Account') || (e.text || '').includes('Payee'));
      const isMetaNum = ((e.text || '').includes('INVOICE NUMBER') || (e.text || '').includes('QUOTATION NUMBER') || (e.text || '').includes('IN-TS-') || (e.text || '').includes('QT-TS-'));
      const isDiscLabel = ((e.text || '').includes('Total Discount') || (e.text || '').includes('Service & Transport Charges'));
      const isDiscAmount = ((e.text || '').split('\n').length === 2 && (e.y >= 670 && e.y <= 730 && e.x >= 580));

      if (isTotalsLabel) {
        const fsz = formatElementFontSize(e, '9.5pt');
        const weight = e.bold ? '800' : '400';
        const fStyle = e.it ? 'italic' : 'normal';
        const textDec = e.ul ? 'underline' : 'none';
        c.innerHTML = `<div style="width:100%;height:100%;display:flex;flex-direction:column;justify-content:center;gap:6px;line-height:1.35;font-weight:${weight};font-style:${fStyle};text-decoration:${textDec};font-size:${fsz};color:${e.color || '#7f1d1d'};">
          <div style="display:flex;align-items:center;white-space:nowrap;"><span style="flex:1;">Advance Payment (LKR)</span><span style="width:14px;text-align:right;font-weight:${weight};">:</span></div>
          <div style="display:flex;align-items:center;white-space:nowrap;"><span style="flex:1;">Balance Payment (LKR)</span><span style="width:14px;text-align:right;font-weight:${weight};">:</span></div>
        </div>`;
      } else if (isTotalsAmount) {
        const fsz = formatElementFontSize(e, '10.5pt');
        const weight = e.bold ? '800' : '400';
        const fStyle = e.it ? 'italic' : 'normal';
        const textDec = e.ul ? 'underline' : 'none';
        c.innerHTML = `<div style="width:100%;height:100%;display:flex;flex-direction:column;justify-content:center;gap:6px;line-height:1.35;font-weight:${weight};font-style:${fStyle};text-decoration:${textDec};text-align:right;font-size:${fsz};color:${e.color || '#7f1d1d'};">
          <div>0.00</div>
          <div>184,630.00</div>
        </div>`;
      } else if (isGrandTotalLabel) {
        s.textAlign = 'left';
        const fsz = formatElementFontSize(e, '11pt');
        const weight = e.bold ? '900' : '500';
        const fStyle = e.it ? 'italic' : 'normal';
        const textDec = e.ul ? 'underline' : 'none';
        c.innerHTML = `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:flex-start;padding-left:18px;white-space:nowrap;font-weight:${weight};font-style:${fStyle};text-decoration:${textDec};font-size:${fsz};color:${e.color || '#000000'};letter-spacing:0.01em;">INVOICE TOTAL (LKR):</div>`;
      } else if (isGrandTotalAmount) {
        s.textAlign = 'right';
        const fsz = formatElementFontSize(e, '12.5pt');
        const weight = e.bold ? '900' : '500';
        const fStyle = e.it ? 'italic' : 'normal';
        const textDec = e.ul ? 'underline' : 'none';
        c.innerHTML = `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:flex-end;padding-right:20px;white-space:nowrap;font-weight:${weight};font-style:${fStyle};text-decoration:${textDec};font-size:${fsz};color:${e.color || '#000000'};">184,630.00</div>`;
      } else if (isDiscLabel) {
        const fsz = formatElementFontSize(e, '10pt');
        const weight = e.bold ? '800' : '400';
        const fStyle = e.it ? 'italic' : 'normal';
        const textDec = e.ul ? 'underline' : 'none';
        c.innerHTML = `<div style="width:100%;height:100%;display:flex;flex-direction:column;justify-content:space-between;line-height:1.45;font-weight:${weight};font-style:${fStyle};text-decoration:${textDec};font-family:${e.font || 'Cambria, Georgia, serif'};font-size:${fsz};color:${e.color || '#c8161d'};">
          <div style="display:flex;justify-content:flex-end;align-items:center;white-space:nowrap;"><span style="text-align:right;">Total Discount (LKR)</span><span style="width:18px;text-align:center;font-weight:${weight};margin-left:4px;">:</span></div>
          <div style="display:flex;justify-content:flex-end;align-items:center;white-space:nowrap;"><span style="text-align:right;">Service &amp; Transport Charges (LKR)</span><span style="width:18px;text-align:center;font-weight:${weight};margin-left:4px;">:</span></div>
        </div>`;
      } else if (isDiscAmount) {
        const fsz = formatElementFontSize(e, '10.5pt');
        const weight = e.bold ? '800' : '400';
        const fStyle = e.it ? 'italic' : 'normal';
        const textDec = e.ul ? 'underline' : 'none';
        c.innerHTML = `<div style="width:100%;height:100%;display:flex;flex-direction:column;justify-content:space-between;line-height:1.45;font-weight:${weight};font-style:${fStyle};text-decoration:${textDec};color:${e.color || '#c8161d'};text-align:right;font-family:${e.font || 'Cambria, Georgia, serif'};font-size:${fsz};">
          <div>0.00</div>
          <div>0.00</div>
        </div>`;
      } else if (isBankLines) {
        const fsz = formatElementFontSize(e, '8.5pt');
        const weight = (e.bold === 1 || e.bold === '1' || e.bold === true || e.bold === 'bold' || e.bold >= 700) ? '700' : '400';
        const lblWeight = weight;
        const colWeight = weight;
        const fStyle = e.it ? 'italic' : 'normal';
        const textDec = e.ul ? 'underline' : 'none';
        const bankFont = e.font || e.fontFamily || 'inherit';

        let bankLabel = 'Bank';
        let bankVal = ls.bankNameFull || '-';
        let accLabel = 'Account';
        let accVal = ls.bankAcc || '-';
        let payeeLabel = 'Payee';
        let payeeVal = ls.bankHolder || '-';

        const lines = (e.text || '').split('\n').filter(Boolean);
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

        c.innerHTML = `<div style="width:100%;height:100%;display:flex;flex-direction:column;justify-content:space-between;line-height:1.35;font-weight:${weight};font-style:${fStyle};text-decoration:${textDec};font-size:${fsz};color:${e.color || '#1d2fb5'};font-family:${bankFont};text-align:${e.al || 'left'};">
          <div style="display:flex;align-items:center;white-space:nowrap;"><span style="display:inline-block;width:52px;flex-shrink:0;font-weight:${lblWeight};">${bankLabel}</span><span style="width:12px;text-align:center;flex-shrink:0;font-weight:${colWeight};">:</span><span style="padding-left:4px;white-space:nowrap;font-weight:${weight};">${bankVal}</span></div>
          <div style="display:flex;align-items:center;white-space:nowrap;"><span style="display:inline-block;width:52px;flex-shrink:0;font-weight:${lblWeight};">${accLabel}</span><span style="width:12px;text-align:center;flex-shrink:0;font-weight:${colWeight};">:</span><span style="padding-left:4px;white-space:nowrap;font-weight:${weight};">${accVal}</span></div>
          <div style="display:flex;align-items:center;white-space:nowrap;"><span style="display:inline-block;width:52px;flex-shrink:0;font-weight:${lblWeight};">${payeeLabel}</span><span style="width:12px;text-align:center;flex-shrink:0;font-weight:${colWeight};">:</span><span style="padding-left:4px;white-space:nowrap;font-weight:${weight};">${payeeVal}</span></div>
        </div>`;
      } else if (isMetaNum) {
        if (!e.fill) s.background = '#a4bdfc';
        if (!e.bc) s.border = '1.2px solid #799df2';
        if (!e.r) s.borderRadius = '2px';
        s.color = e.color || '#1d2fb5';
        const fsz = formatElementFontSize(e, '10.5pt');
        const weight = e.bold ? '800' : '400';
        const fStyle = e.it ? 'italic' : 'normal';
        const textDec = e.ul ? 'underline' : 'none';
        c.innerHTML = `<div style="width:100%;height:100%;display:flex;flex-direction:column;justify-content:center;line-height:1.35;padding:2px 8px;font-family:${e.font || "'Courier New', Courier, monospace"};font-weight:${weight};font-style:${fStyle};text-decoration:${textDec};font-size:${fsz};">
          <div style="display:flex;align-items:center;white-space:nowrap;"><span style="display:inline-block;width:142px;flex-shrink:0;">INVOICE NUMBER</span><span style="width:14px;text-align:center;flex-shrink:0;">:</span><span style="padding-left:6px;">IN-TS-2026-00041</span></div>
          <div style="display:flex;align-items:center;white-space:nowrap;"><span style="display:inline-block;width:142px;flex-shrink:0;">INVOICE DATE</span><span style="width:14px;text-align:center;flex-shrink:0;">:</span><span style="padding-left:6px;">20/10/2026</span></div>
        </div>`;
      } else if ((e.text || '').startsWith('BILLED TO:') || (e.text || '').includes('BILLED TO:\n')) {
        const parts = (e.text || '').split('\n').filter(Boolean);
        const title = parts[0] || 'BILLED TO:';
        const fsz = formatElementFontSize(e, '11pt');
        const weight = e.bold ? '700' : '400';
        const fStyle = e.it ? 'italic' : 'normal';
        const textDec = e.ul ? 'underline' : 'none';
        const rest = parts.slice(1).map(l => `<div style="color:#000000;font-weight:${weight};font-style:${fStyle};text-decoration:${textDec};padding-left:14px;line-height:1.35;white-space:normal;word-break:break-word;font-size:${fsz};">${l}</div>`).join('');
        c.innerHTML = `<div style="width:100%;height:100%;display:flex;flex-direction:column;justify-content:flex-start;line-height:1.25;"><div style="color:#1d2fb5;font-weight:700;font-size:12px;margin-bottom:2px;line-height:1.2;">${title}</div>${rest}</div>`;
      } else {
        const isSignatory = ((e.text || '').includes('Founder Solution') || (e.text || '').includes('Issued By') || (e.text || '').includes('Authorized Signature'));
        if (isSignatory) {
          s.overflow = 'visible';
          c.style.whiteSpace = 'nowrap';
          c.style.wordBreak = 'normal';
          c.style.overflow = 'visible';
          c.textContent = e.text;
        } else {
          const isTagline = ((e.text || '').includes('ARTIFICIAL INTELLIGENCE') || (e.text || '').includes('DIGITAL SOLUTIONS') || (e.text || '').includes('ENHANCED POWER') || (e.text || '').includes('POWERED WITH'));
          if (isTagline) {
            s.overflow = 'visible';
            c.style.overflow = 'visible';
            c.style.textAlign = 'center';
            let tagText = e.text || '';
            if (!tagText.includes('\n')) {
              if (tagText.includes(' WITH ARTIFICIAL')) tagText = tagText.replace(' WITH ARTIFICIAL', ' WITH\nARTIFICIAL');
              else if (tagText.includes(' ENHANCED POWER')) tagText = tagText.replace(' ENHANCED POWER', '\nENHANCED POWER');
              else if (tagText.includes(' POWERED WITH')) tagText = tagText.replace(' POWERED WITH', '\nPOWERED WITH');
              else if (tagText.includes('& DIGITAL SOLUTIONS ')) tagText = tagText.replace('& DIGITAL SOLUTIONS ', '& DIGITAL SOLUTIONS\n');
            }
            c.innerHTML = tagText.split('\n').filter(Boolean).map(l => `<div style="line-height:1.25;white-space:nowrap;">${l}</div>`).join('');
          } else if ((e.text || '').includes('\n') && ((e.text || '').includes('Hittetiya') || (e.text || '').includes('OSHADHA') || (e.text || '').includes('Oshada') || ((e.x >= 400 && e.x <= 550) && (e.y >= 160 && e.y <= 250)))) {
            const lines = (e.text || '').split('\n').filter(Boolean);
            const isElemBold = Boolean(e.bold === 1 || e.bold === '1' || e.bold === true || e.bold === 'bold' || e.bold >= 600);
            c.style.whiteSpace = 'normal';
            c.style.wordBreak = 'break-word';
            c.innerHTML = lines.map((l, idx) => {
              const isLineBold = isElemBold || (idx === 0 || idx === lines.length - 1);
              return `<div style="line-height:1.35;font-weight:${isLineBold ? 700 : 400};">${l}</div>`;
            }).join('');
          } else {
            c.style.whiteSpace = 'pre-wrap';
            c.style.wordBreak = 'break-word';
            c.textContent = e.text;
          }
        }
      }
    }
    else if (e.type === 'table') c.innerHTML = e.html;
    else if (e.type === 'img') c.innerHTML = '<img src="' + e.src + '" style="' + (e.grayscale ? 'filter: grayscale(100%);' : '') + (isWatermarkElem ? 'pointer-events:none;' : '') + '">';
    else if (e.type === 'wave') {
      s.background = 'transparent';
      c.innerHTML =
        '<svg viewBox="0 0 800 100" preserveAspectRatio="none" style="width:100%;height:100%;display:block"><path fill="' +
        (e.fill || '#1e3a8a') +
        '" d="' +
        (e.html === '2'
          ? 'M0 30C120 90 300 90 450 40S700 0 800 40L800 100 0 100Z'
          : 'M0 40C150 0 300 0 450 40S700 90 800 30L800 100 0 100Z') +
        '"/></svg>';
    }
    d.appendChild(c);
    return d;
  }

  // ==========================================================================
  // MICROSOFT WORD STYLE TABLE DRAG RESIZING (EVERY COLUMN & ROW ADJUSTABLE)
  // ==========================================================================
  function setupTableGridResizers(d, c, e) {
    const table = c.querySelector('table');
    if (!table) return;

    let resizerOverlay = d.querySelector('.table-resizers-container');
    if (!resizerOverlay) {
      resizerOverlay = document.createElement('div');
      resizerOverlay.className = 'table-resizers-container';
      d.appendChild(resizerOverlay);
    } else {
      resizerOverlay.innerHTML = '';
    }

    const guideLine = document.createElement('div');
    guideLine.className = 'table-resizer-guideline';
    guideLine.style.cssText = 'position:absolute;display:none;pointer-events:none;z-index:35;background:#2563eb;box-shadow:0 0 6px rgba(37,99,235,0.7);';
    resizerOverlay.appendChild(guideLine);

    const badge = document.createElement('div');
    badge.className = 'table-resize-badge';
    badge.style.display = 'none';
    resizerOverlay.appendChild(badge);

    const refreshPositions = () => {
      if (!d.isConnected) return;
      const thead = table.querySelector('thead');
      const firstTr = thead ? thead.querySelector('tr') : table.querySelector('tr');
      if (!firstTr) return;

      const ths = Array.from(firstTr.querySelectorAll('th, td'));
      const allTrs = Array.from(table.querySelectorAll('tr'));
      if (!ths.length || !allTrs.length) return;

      resizerOverlay.querySelectorAll('.table-col-resizer, .table-row-resizer').forEach((el) => el.remove());

      // 1. Column Resizers (Vertical divider handles between every adjacent column)
      for (let i = 0; i < ths.length - 1; i++) {
        const th = ths[i];
        const nextTh = ths[i + 1];
        const colRight = th.offsetLeft + th.offsetWidth;

        const colHandle = document.createElement('div');
        colHandle.className = 'table-col-resizer';
        colHandle.title = `Drag to adjust "${th.textContent.trim()}" & "${nextTh.textContent.trim()}" column widths`;
        colHandle.style.left = colRight + 'px';
        colHandle.innerHTML = '<div class="table-resizer-line"></div>';
        resizerOverlay.appendChild(colHandle);

        colHandle.onpointerdown = (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          colHandle.setPointerCapture(ev.pointerId);
          colHandle.classList.add('active');

          const startClientX = ev.clientX;
          const widths = ths.map((t) => t.offsetWidth);
          const startW1 = widths[i];
          const startW2 = widths[i + 1];
          const totalW = widths.reduce((a, b) => a + b, 0);

          guideLine.style.display = 'block';
          guideLine.style.width = '2px';
          guideLine.style.height = table.offsetHeight + 'px';
          guideLine.style.top = '0px';
          guideLine.style.left = colRight + 'px';

          badge.style.display = 'block';
          badge.style.top = '-26px';
          badge.style.left = Math.max(0, colRight - 40) + 'px';
          badge.textContent = `${Math.round(startW1)}px | ${Math.round(startW2)}px`;

          const onPointerMove = (m) => {
            const deltaX = (m.clientX - startClientX) / S;
            const minW = 20;
            const maxDelta = startW2 - minW;
            const minDelta = minW - startW1;
            const clampedDelta = Math.max(minDelta, Math.min(maxDelta, deltaX));

            const newW1 = startW1 + clampedDelta;
            const newW2 = startW2 - clampedDelta;

            const pct1 = ((newW1 / totalW) * 100).toFixed(2) + '%';
            const pct2 = ((newW2 / totalW) * 100).toFixed(2) + '%';

            ths[i].style.width = pct1;
            ths[i + 1].style.width = pct2;

            allTrs.forEach((tr) => {
              if (tr.children[i]) tr.children[i].style.width = pct1;
              if (tr.children[i + 1]) tr.children[i + 1].style.width = pct2;
            });

            e.customTableWidths = true;

            const currentRight = ths[i].offsetLeft + ths[i].offsetWidth;
            colHandle.style.left = currentRight + 'px';
            guideLine.style.left = currentRight + 'px';
            badge.style.left = Math.max(0, currentRight - 50) + 'px';
            badge.textContent = `${ths[i].textContent.trim().slice(0, 10)}: ${Math.round(newW1)}px (${pct1}) | ${ths[i + 1].textContent.trim().slice(0, 10)}: ${Math.round(newW2)}px (${pct2})`;
          };

          const onPointerUp = () => {
            try { colHandle.releasePointerCapture(ev.pointerId); } catch (_) {}
            colHandle.classList.remove('active');
            guideLine.style.display = 'none';
            badge.style.display = 'none';
            removeEventListener('pointermove', onPointerMove);
            removeEventListener('pointerup', onPointerUp);

            let colgroup = table.querySelector('colgroup');
            if (!colgroup) {
              colgroup = document.createElement('colgroup');
              table.insertBefore(colgroup, table.firstChild);
            }
            colgroup.innerHTML = ths.map((t) => `<col style="width: ${t.style.width || 'auto'};">`).join('');

            e.colWidths = ths.map((t) => t.style.width);
            e.customTableWidths = true;
            table.style.tableLayout = 'fixed';
            table.style.width = '100%';

            e.html = table.outerHTML;
            livePublishDesign();
            snap();
            refreshPositions();
          };

          addEventListener('pointermove', onPointerMove);
          addEventListener('pointerup', onPointerUp);
        };
      }

      // 2. Rightmost Table Edge Resizer (Expands last column & total table width)
      if (ths.length > 0) {
        const lastIdx = ths.length - 1;
        const lastTh = ths[lastIdx];
        const lastRight = lastTh.offsetLeft + lastTh.offsetWidth;

        const rightmostHandle = document.createElement('div');
        rightmostHandle.className = 'table-col-resizer table-rightmost-resizer';
        rightmostHandle.title = 'Drag to adjust table total width & last column width';
        rightmostHandle.style.left = lastRight + 'px';
        rightmostHandle.innerHTML = '<div class="table-resizer-line"></div>';
        resizerOverlay.appendChild(rightmostHandle);

        rightmostHandle.onpointerdown = (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          rightmostHandle.setPointerCapture(ev.pointerId);
          rightmostHandle.classList.add('active');

          const startClientX = ev.clientX;
          const startTableW = e.w || table.offsetWidth;

          guideLine.style.display = 'block';
          guideLine.style.width = '2px';
          guideLine.style.height = table.offsetHeight + 'px';
          guideLine.style.top = '0px';
          guideLine.style.left = lastRight + 'px';

          badge.style.display = 'block';
          badge.style.top = '-26px';
          badge.style.left = Math.max(0, lastRight - 40) + 'px';
          badge.textContent = `Table: ${Math.round(startTableW)}px`;

          const onPointerMove = (m) => {
            const deltaX = (m.clientX - startClientX) / S;
            const newTableW = Math.max(260, Math.round(startTableW + deltaX));
            e.w = newTableW;
            d.style.width = newTableW + 'px';

            const currentRight = lastTh.offsetLeft + lastTh.offsetWidth;
            rightmostHandle.style.left = currentRight + 'px';
            guideLine.style.left = currentRight + 'px';
            badge.style.left = Math.max(0, currentRight - 50) + 'px';
            badge.textContent = `Table Width: ${newTableW}px`;
          };

          const onPointerUp = () => {
            try { rightmostHandle.releasePointerCapture(ev.pointerId); } catch (_) {}
            rightmostHandle.classList.remove('active');
            guideLine.style.display = 'none';
            badge.style.display = 'none';
            removeEventListener('pointermove', onPointerMove);
            removeEventListener('pointerup', onPointerUp);

            let colgroup = table.querySelector('colgroup');
            if (!colgroup) {
              colgroup = document.createElement('colgroup');
              table.insertBefore(colgroup, table.firstChild);
            }
            colgroup.innerHTML = ths.map((t) => `<col style="width: ${t.style.width || 'auto'};">`).join('');

            e.colWidths = ths.map((t) => t.style.width);
            e.customTableWidths = true;
            table.style.tableLayout = 'fixed';
            table.style.width = '100%';

            e.html = table.outerHTML;
            livePublishDesign();
            snap();
            refreshPositions();
          };

          addEventListener('pointermove', onPointerMove);
          addEventListener('pointerup', onPointerUp);
        };
      }

      // 3. Row Resizers (Horizontal divider handles at the bottom of EVERY row)
      allTrs.forEach((tr, rowIdx) => {
        const rowBottom = tr.offsetTop + tr.offsetHeight;

        const rowHandle = document.createElement('div');
        rowHandle.className = 'table-row-resizer';
        const rowLabel = rowIdx === 0 ? 'Header' : `Row ${rowIdx}`;
        rowHandle.title = `Drag to adjust height of ${rowLabel}`;
        rowHandle.style.top = rowBottom + 'px';
        rowHandle.innerHTML = '<div class="table-resizer-line"></div>';
        resizerOverlay.appendChild(rowHandle);

        rowHandle.onpointerdown = (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          rowHandle.setPointerCapture(ev.pointerId);
          rowHandle.classList.add('active');

          const startClientY = ev.clientY;
          const startRowH = tr.offsetHeight;

          guideLine.style.display = 'block';
          guideLine.style.height = '2px';
          guideLine.style.width = table.offsetWidth + 'px';
          guideLine.style.left = '0px';
          guideLine.style.top = rowBottom + 'px';

          badge.style.display = 'block';
          badge.style.left = '-75px';
          badge.style.top = Math.max(0, rowBottom - 12) + 'px';
          badge.textContent = `${rowLabel}: ${startRowH}px`;

          const onPointerMove = (m) => {
            const deltaY = (m.clientY - startClientY) / S;
            const minH = 16;
            const newRowH = Math.max(minH, Math.round(startRowH + deltaY));

            tr.style.height = newRowH + 'px';
            Array.from(tr.children).forEach((cell) => {
              cell.style.height = newRowH + 'px';
            });

            const newTableH = Math.round(table.offsetHeight);
            e.h = newTableH;
            d.style.height = e.h + 'px';

            const currentBottom = tr.offsetTop + tr.offsetHeight;
            rowHandle.style.top = currentBottom + 'px';
            guideLine.style.top = currentBottom + 'px';
            badge.style.top = Math.max(0, currentBottom - 12) + 'px';
            badge.textContent = `${rowLabel}: ${newRowH}px`;
          };

          const onPointerUp = () => {
            try { rowHandle.releasePointerCapture(ev.pointerId); } catch (_) {}
            rowHandle.classList.remove('active');
            guideLine.style.display = 'none';
            badge.style.display = 'none';
            removeEventListener('pointermove', onPointerMove);
            removeEventListener('pointerup', onPointerUp);

            if (rowIdx === 0) {
              e.headerHeight = newRowH;
            } else {
              e.rowHeight = newRowH + 'px';
            }

            e.html = table.outerHTML;
            livePublishDesign();
            snap();
            refreshPositions();
          };

          addEventListener('pointermove', onPointerMove);
          addEventListener('pointerup', onPointerUp);
        };
      });
    };

    // Keep handle positions aligned on hover and after DOM updates
    d.addEventListener('mouseenter', refreshPositions);
    requestAnimationFrame(refreshPositions);
    setTimeout(refreshPositions, 80);
  }

  const grp = (e) => (e.g ? els.filter((x) => x.g === e.g).map((x) => x.id) : [e.id]);

  function render() {
    if (!page) return;
    ensureTotalsParity(els);
    page.innerHTML = '';
    els.forEach((e) => {
      const d = build(e);
      const c = d.firstChild;
      d.dataset.id = e.id;
      if (sel.has(e.id)) d.classList.add('sel');
      const controls = document.createElement('div');
      controls.className = 'canva-controls';
      controls.innerHTML = `
        <div class="canva-handle canva-corner-handle canva-h-tl" data-dir="tl" title="Resize"></div>
        <div class="canva-handle canva-corner-handle canva-h-tr" data-dir="tr" title="Resize"></div>
        <div class="canva-handle canva-corner-handle canva-h-bl" data-dir="bl" title="Resize"></div>
        <div class="canva-handle canva-corner-handle canva-h-br" data-dir="br" title="Resize"></div>
        <div class="canva-handle canva-edge-handle canva-h-t" data-dir="t" title="Resize Up / Down"></div>
        <div class="canva-handle canva-edge-handle canva-h-b" data-dir="b" title="Resize Up / Down"></div>
        <div class="canva-handle canva-edge-handle canva-h-l" data-dir="l" title="Resize Left / Right"></div>
        <div class="canva-handle canva-edge-handle canva-h-r" data-dir="r" title="Resize Left / Right"></div>
        <div class="h-rot-line"></div>
        <div class="h-rot" title="Rotate 360° (Hold Shift to snap)">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#000000" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21.5 2v6h-6"/>
            <path d="M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
          </svg>
        </div>
        <div class="canva-rot-badge hide">0°</div>
      `;
      d.appendChild(controls);

      d.onpointerdown = (ev) => {
        if (c.isContentEditable) return;
        ev.preventDefault();
        ev.stopPropagation();

        const wasAlreadyMulti = sel.size > 1 && sel.has(e.id);

        if (ev.shiftKey) {
          sel.has(e.id) ? sel.delete(e.id) : grp(e).forEach((i) => sel.add(i));
        } else if (!sel.has(e.id)) {
          sel = new Set(grp(e));
        }
        mark();
        if (e.lock) return;

        // 1. Rotation handle interaction (Full 360°)
        const rotHandle = ev.target.closest('.h-rot');
        if (rotHandle && sel.size === 1) {
          rotHandle.style.cursor = 'grabbing';
          const rect = page.getBoundingClientRect();
          const cx = e.x + e.w / 2;
          const cy = e.y + e.h / 2;
          const badge = d.querySelector('.canva-rot-badge');
          if (badge) {
            badge.classList.remove('hide');
            badge.textContent = `${Math.round(e.rot || 0)}°`;
          }

          const pageRect = page.getBoundingClientRect();
          const curScaleX = (pageRect.width && page.offsetWidth) ? (pageRect.width / page.offsetWidth) : (S || 1);
          const curScaleY = (pageRect.height && page.offsetHeight) ? (pageRect.height / page.offsetHeight) : (S || 1);

          const mv = (m) => {
            const mx = (m.clientX - pageRect.left) / curScaleX;
            const my = (m.clientY - pageRect.top) / curScaleY;
            let rad = Math.atan2(my - cy, mx - cx);
            let deg = Math.round(rad * (180 / Math.PI)) - 90;
            deg = ((deg % 360) + 360) % 360;

            const snapThreshold = m.shiftKey ? 15 : 3;
            const snapAngles = [0, 45, 90, 135, 180, 225, 270, 315, 360];
            for (const snap of snapAngles) {
              if (Math.abs(deg - snap) <= snapThreshold || Math.abs(deg - (snap - 360)) <= snapThreshold) {
                deg = snap % 360;
                break;
              }
            }

            e.rot = deg;
            d.style.transform = `rotate(${deg}deg)`;
            if (badge) badge.textContent = `${deg}°`;
            if ($('rot')) $('rot').value = deg;
            livePublishDesign();
          };

          const u = () => {
            rotHandle.style.cursor = 'grab';
            if (badge) badge.classList.add('hide');
            removeEventListener('pointermove', mv);
            removeEventListener('pointerup', u);
            snap();
          };
          addEventListener('pointermove', mv);
          addEventListener('pointerup', u);
          return;
        }

        // 2. 8-Direction Resize handles (tl, tr, bl, br, t, b, l, r)
        const resizeHandle = ev.target.closest('.canva-handle');
        if (resizeHandle && sel.size === 1) {
          const dir = resizeHandle.dataset.dir;
          const startX = e.x;
          const startY = e.y;
          const startW = e.w;
          const startH = e.h;
          const rotDeg = e.rot || 0;
          const theta = (rotDeg * Math.PI) / 180;
          const cos = Math.cos(-theta);
          const sin = Math.sin(-theta);

          const startCx = startX + startW / 2;
          const startCy = startY + startH / 2;
          const sx = ev.clientX;
          const sy = ev.clientY;

          const pageRect = page.getBoundingClientRect();
          const curScaleX = (pageRect.width && page.offsetWidth) ? (pageRect.width / page.offsetWidth) : (S || 1);
          const curScaleY = (pageRect.height && page.offsetHeight) ? (pageRect.height / page.offsetHeight) : (S || 1);

          const mv = (m) => {
            const dx = (m.clientX - sx) / curScaleX;
            const dy = (m.clientY - sy) / curScaleY;

            // Project mouse delta into element's local unrotated coordinate space:
            const ldx = dx * cos - dy * sin;
            const ldy = dx * sin + dy * cos;

            let localDw = 0;
            let localDh = 0;

            if (dir.includes('r')) localDw = ldx;
            if (dir.includes('l')) localDw = -ldx;
            if (dir.includes('b')) localDh = ldy;
            if (dir.includes('t')) localDh = -ldy;

            const newW = Math.max(10, Math.round(startW + localDw));
            const newH = Math.max(5, Math.round(startH + localDh));
            const actualDw = newW - startW;
            const actualDh = newH - startH;

            let localShiftX = 0;
            let localShiftY = 0;
            if (dir.includes('r')) localShiftX = actualDw / 2;
            if (dir.includes('l')) localShiftX = -actualDw / 2;
            if (dir.includes('b')) localShiftY = actualDh / 2;
            if (dir.includes('t')) localShiftY = -actualDh / 2;

            const worldShiftX = localShiftX * Math.cos(theta) - localShiftY * Math.sin(theta);
            const worldShiftY = localShiftX * Math.sin(theta) + localShiftY * Math.cos(theta);

            const newCx = startCx + worldShiftX;
            const newCy = startCy + worldShiftY;

            e.w = newW;
            e.h = newH;
            e.x = Math.round(newCx - newW / 2);
            e.y = Math.round(newCy - newH / 2);

            d.style.width = e.w + 'px';
            d.style.height = e.h + 'px';
            d.style.left = e.x + 'px';
            d.style.top = e.y + 'px';
            livePublishDesign();
          };

          const u = () => {
            removeEventListener('pointermove', mv);
            removeEventListener('pointerup', u);
            snap();
          };
          addEventListener('pointermove', mv);
          addEventListener('pointerup', u);
          return;
        }

        // 3. Move element(s)
        const it = E().map((o) => ({ o, x: o.x, y: o.y, w: o.w, h: o.h }));
        const sx = ev.clientX;
        const sy = ev.clientY;
        let hasMoved = false;

        const pageRect = page.getBoundingClientRect();
        const curScaleX = (pageRect.width && page.offsetWidth) ? (pageRect.width / page.offsetWidth) : (S || 1);
        const curScaleY = (pageRect.height && page.offsetHeight) ? (pageRect.height / page.offsetHeight) : (S || 1);

        const mv = (m) => {
          const dx = (m.clientX - sx) / curScaleX;
          const dy = (m.clientY - sy) / curScaleY;
          if (Math.abs(dx) > 3 || Math.abs(dy) > 3) hasMoved = true;
          it.forEach((i) => {
            const n = page.querySelector('[data-id="' + i.o.id + '"]');
            if (!n) return;
            i.o.x = Math.round(i.x + dx);
            i.o.y = Math.round(i.y + dy);
            n.style.left = i.o.x + 'px';
            n.style.top = i.o.y + 'px';
          });
          livePublishDesign();
        };

        const u = () => {
          removeEventListener('pointermove', mv);
          removeEventListener('pointerup', u);
          // Canva Pro sub-selection: if user clicked on an item inside a selected group without dragging, isolate it!
          if (!hasMoved && wasAlreadyMulti) {
            sel = new Set([e.id]);
            mark();
          }
          snap();
        };
        addEventListener('pointermove', mv);
        addEventListener('pointerup', u);
      };

      d.ondblclick = (ev) => {
        ev.stopPropagation();
        // Immediately isolate this element like Canva Pro
        sel = new Set([e.id]);
        mark();
        if (e.type === 'text') {
          c.contentEditable = 'true';
          d.style.cursor = 'text';
          c.focus();
          try {
            const range = document.createRange();
            range.selectNodeContents(c);
            const selObj = window.getSelection();
            selObj.removeAllRanges();
            selObj.addRange(range);
          } catch (_) {}
        } else if (e.type === 'table') {
          // Enable direct inline cell editing on table headers and data cells
          const cells = c.querySelectorAll('th, td');
          cells.forEach((cell) => {
            cell.contentEditable = 'true';
            cell.style.outline = '1.5px dashed #000000';
            cell.style.cursor = 'text';

            cell.oninput = () => {
              const clone = c.cloneNode(true);
              clone.querySelectorAll('th, td').forEach((cl) => {
                cl.removeAttribute('contenteditable');
                cl.style.outline = '';
                cl.style.cursor = '';
              });
              e.html = clone.innerHTML;
              livePublishDesign();
            };

            cell.onblur = () => {
              setTimeout(() => {
                const active = document.activeElement;
                if (!c.contains(active)) {
                  cells.forEach((cl) => {
                    cl.removeAttribute('contenteditable');
                    cl.style.outline = '';
                    cl.style.cursor = '';
                  });
                  e.html = c.innerHTML;
                  snap();
                }
              }, 120);
            };
          });

          const targetCell = ev.target.closest('th, td') || c.querySelector('th, td');
          if (targetCell) {
            targetCell.focus();
            try {
              const range = document.createRange();
              range.selectNodeContents(targetCell);
              const selObj = window.getSelection();
              selObj.removeAllRanges();
              selObj.addRange(range);
            } catch (_) {}
          }
        }
      };

      c.oninput = () => {
        if (e.type === 'text') {
          e.text = c.innerText;
        } else if (e.type === 'table') {
          const clone = c.cloneNode(true);
          clone.querySelectorAll('th, td').forEach((cl) => {
            cl.removeAttribute('contenteditable');
            cl.style.outline = '';
            cl.style.cursor = '';
          });
          e.html = clone.innerHTML;
        }
        livePublishDesign();
      };

      c.onblur = () => {
        if (e.type === 'table') {
          c.querySelectorAll('th, td').forEach((cl) => {
            cl.removeAttribute('contenteditable');
            cl.style.outline = '';
            cl.style.cursor = '';
          });
          e.html = c.innerHTML;
          snap();
          return;
        }
        if (!c.isContentEditable) return;
        c.contentEditable = 'false';
        d.style.cursor = 'move';
        if (e.type === 'text') e.text = c.innerText;
        snap();
      };

      page.appendChild(d);
      if (e.type === 'table') {
        setupTableGridResizers(d, c, e);
      }
    });
    updateBlueprintGuideDom();
    sync();
  }

  function mark() {
    if (!page) return;
    page.querySelectorAll('.el').forEach((n) => n.classList.toggle('sel', sel.has(+n.dataset.id)));
    sync();
  }

  if (page) {
    page.onpointerdown = (ev) => {
      if (ev.target === page) {
        sel.clear();
        mark();
      }
    };
    page.ondragover = (ev) => {
      ev.preventDefault();
      ev.dataTransfer.dropEffect = 'copy';
    };
    page.ondrop = (ev) => {
      ev.preventDefault();
      const src = ev.dataTransfer.getData('text/plain');
      if (src && (src.startsWith('data:image') || src.startsWith('http') || src.startsWith('/') || src.startsWith('blob:'))) {
        const rect = page.getBoundingClientRect();
        const dropX = Math.max(0, Math.round((ev.clientX - rect.left) / S));
        const dropY = Math.max(0, Math.round((ev.clientY - rect.top) / S));
        const img = new Image();
        img.onload = () => {
          let w = 160;
          let h = 100;
          if (img.naturalWidth && img.naturalHeight) {
            const maxDim = 180;
            if (img.naturalWidth >= img.naturalHeight) {
              w = maxDim;
              h = Math.round((img.naturalHeight / img.naturalWidth) * maxDim);
            } else {
              h = maxDim;
              w = Math.round((img.naturalWidth / img.naturalHeight) * maxDim);
            }
          }
          const e = mk('img', { src, x: dropX, y: dropY, w: Math.max(30, w), h: Math.max(20, h) });
          els.push(e);
          sel = new Set([e.id]);
          render();
          snap();
          toast('Image placed on canvas!');
        };
        img.onerror = () => {
          const e = mk('img', { src, x: dropX, y: dropY, w: 160, h: 100 });
          els.push(e);
          sel = new Set([e.id]);
          render();
          snap();
          toast('Image placed on canvas!');
        };
        img.src = src;
      }
    };
  }

  function sync() {
    const selected = E();
    if (!selected.length) {
      ['bB', 'bI', 'bU', 'bL', 'bAlLeft', 'bAlCenter', 'bAlRight', 'bAlJustify', 'bCaseUpper', 'bCaseLower', 'bCaseCap'].forEach((i) => {
        const el = $(i);
        if (el) el.classList.remove('on');
      });
      return;
    }

    // Canva Pro intelligent targeting:
    // If there's a text element among selected, use it for typography & text color!
    const textEl = selected.find((x) => x.type === 'text') || selected.find((x) => x.type === 'table') || selected[0];
    // If there's a shape/container element among selected, use it for fill/border!
    const shapeEl = selected.find((x) => x.type !== 'text') || selected[0];

    if ($('ff')) $('ff').value = textEl.font || 'Helvetica, Arial, sans-serif';
    if ($('sz')) $('sz').value = Math.round(parseFloat(textEl.size) || 16);

    const txtColor = textEl.color || (textEl.type === 'table' ? '#111111' : '#111111');
    if ($('cc')) $('cc').value = txtColor;
    const txtBar = $('text-color-preview-bar');
    if (txtBar) txtBar.style.borderBottomColor = txtColor;

    const fillColor = (shapeEl.fill && shapeEl.fill[0] === '#') ? shapeEl.fill : '#1e40af';
    if ($('cf')) $('cf').value = fillColor;
    const fillChip = $('fill-color-preview');
    if (fillChip) fillChip.style.background = shapeEl.fill || 'transparent';

    if ($('cb')) $('cb').value = shapeEl.bc || '#000000';
    if ($('bw')) $('bw').value = shapeEl.bw || 0;
    if ($('rd')) $('rd').value = shapeEl.r || 0;
    if ($('op')) $('op').value = shapeEl.op !== undefined ? shapeEl.op : 1;
    if ($('rot')) $('rot').value = Math.round(shapeEl.rot || 0);

    [
      ['bB', 'bold'],
      ['bI', 'it'],
      ['bU', 'ul'],
      ['bL', 'lock']
    ].forEach(([i, k]) => {
      const el = $(i);
      if (el) el.classList.toggle('on', !!textEl[k]);
    });

    const curAlign = textEl.al || 'left';
    if ($('bAlLeft')) $('bAlLeft').classList.toggle('on', curAlign === 'left');
    if ($('bAlCenter')) $('bAlCenter').classList.toggle('on', curAlign === 'center');
    if ($('bAlRight')) $('bAlRight').classList.toggle('on', curAlign === 'right');
    if ($('bAlJustify')) $('bAlJustify').classList.toggle('on', curAlign === 'justify');

    const curCase = textEl.tt || 'none';
    if ($('bCaseUpper')) $('bCaseUpper').classList.toggle('on', curCase === 'uppercase');
    if ($('bCaseLower')) $('bCaseLower').classList.toggle('on', curCase === 'lowercase');
    if ($('bCaseCap')) $('bCaseCap').classList.toggle('on', curCase === 'capitalize');

    // If color popover is open, update its highlights
    const pop = $('canva-color-popover');
    if (pop && !pop.classList.contains('hide')) {
      renderColorPopover();
    }
    syncSpacingUi();
    if (AP === 'wm') renderWatermarkPanel();
    if (AP === 'ft') renderFooterPanel();
    if (AP === 'lyr') renderLayersPanel();
    if (AP === 'guide') renderBlueprintGuidePanel();
  }

  function toggleCase(type) {
    const selected = E();
    if (!selected.length) return;
    const first = selected.find((x) => x.type === 'text') || selected[0];
    const cur = first.tt || 'none';
    const next = cur === type ? 'none' : type;
    up('tt', next);
  }
  window.toggleCase = toggleCase;

  function changeFontSize(delta) {
    const selected = E();
    if (!selected.length) return;
    const first = selected.find((x) => x.type === 'text') || selected[0];
    const curSize = parseFloat(first.size) || 14;
    const newSize = Math.max(6, Math.min(200, Math.round(curSize + delta)));
    up('size', newSize);
    if ($('sz')) $('sz').value = newSize;
  }
  window.changeFontSize = changeFontSize;

  function syncSpacingUi() {
    const selected = E();
    if (!selected.length) return;
    const textEl = selected.find((x) => x.type === 'text') || selected.find((x) => x.type === 'table') || selected[0];
    const lsVal = textEl.ls !== undefined && textEl.ls !== 'normal' ? parseFloat(textEl.ls) || 0 : 0;
    const rawLh = textEl.lh !== undefined && textEl.lh !== 'normal' ? textEl.lh : 1.35;
    const lhVal = parseFloat(rawLh) || 1.35;

    const lspValEl = $('popover-lsp-val');
    const lspSliderEl = $('popover-lsp-slider');
    if (lspValEl) lspValEl.textContent = `${lsVal > 0 ? '+' : ''}${lsVal} px`;
    if (lspSliderEl) lspSliderEl.value = String(lsVal);

    const lhValEl = $('popover-lh-val');
    const lhSliderEl = $('popover-lh-slider');
    if (lhValEl) lhValEl.textContent = lhVal.toFixed(2);
    if (lhSliderEl) lhSliderEl.value = String(lhVal);

    const txLspVal = $('beta-tx-lsp-val');
    const txLspSlider = $('beta-tx-lsp-slider');
    if (txLspVal) txLspVal.textContent = `${lsVal > 0 ? '+' : ''}${lsVal}px`;
    if (txLspSlider) txLspSlider.value = String(lsVal);

    const txLhVal = $('beta-tx-lh-val');
    const txLhSlider = $('beta-tx-lh-slider');
    if (txLhVal) txLhVal.textContent = lhVal.toFixed(2);
    if (txLhSlider) txLhSlider.value = String(lhVal);

    const spBtn = $('btn-text-spacing');
    if (spBtn) {
      spBtn.classList.toggle('on', lsVal !== 0 || Math.abs(lhVal - 1.35) > 0.05);
    }
  }
  window.syncSpacingUi = syncSpacingUi;

  function changeLetterSpacing(delta) {
    const selected = E();
    if (!selected.length) {
      toast('Select a text box or table to adjust spacing');
      return;
    }
    const textEl = selected.find((x) => x.type === 'text') || selected.find((x) => x.type === 'table') || selected[0];
    const cur = textEl.ls !== undefined && textEl.ls !== 'normal' ? parseFloat(textEl.ls) || 0 : 0;
    let next = Math.round((cur + delta) * 10) / 10;
    if (next < -3) next = -3;
    if (next > 30) next = 30;
    up('ls', next);
    syncSpacingUi();
    toast(`Letter Spacing: ${next > 0 ? '+' : ''}${next}px`);
  }
  window.changeLetterSpacing = changeLetterSpacing;

  function setLetterSpacingFromSlider(val) {
    const num = parseFloat(val) || 0;
    up('ls', num);
    syncSpacingUi();
  }
  window.setLetterSpacingFromSlider = setLetterSpacingFromSlider;

  function changeLineHeight(delta) {
    const selected = E();
    if (!selected.length) {
      toast('Select a text box or table to adjust spacing');
      return;
    }
    const textEl = selected.find((x) => x.type === 'text') || selected.find((x) => x.type === 'table') || selected[0];
    const cur = textEl.lh !== undefined && textEl.lh !== 'normal' ? parseFloat(textEl.lh) || 1.35 : 1.35;
    let next = Math.round((cur + delta) * 100) / 100;
    if (next < 0.8) next = 0.8;
    if (next > 3.0) next = 3.0;
    up('lh', next);
    syncSpacingUi();
    toast(`Line Spacing: ${next}`);
  }
  window.changeLineHeight = changeLineHeight;

  function setLineHeightFromSlider(val) {
    const num = parseFloat(val) || 1.35;
    up('lh', num);
    syncSpacingUi();
  }
  window.setLineHeightFromSlider = setLineHeightFromSlider;

  function toggleSpacingPopup() {
    const pop = $('canva-spacing-popover');
    if (!pop) return;
    const isHidden = pop.classList.contains('hide');
    closeColorPopup();
    if (isHidden) {
      pop.classList.remove('hide');
      syncSpacingUi();
    } else {
      pop.classList.add('hide');
    }
  }
  window.toggleSpacingPopup = toggleSpacingPopup;

  function closeSpacingPopup() {
    const pop = $('canva-spacing-popover');
    if (pop) pop.classList.add('hide');
  }
  window.closeSpacingPopup = closeSpacingPopup;

  let T;
  function up(k, v) {
    if (!sel.size) return;
    const selected = E();
    selected.forEach((e) => {
      if (k === 'color') {
        if (e.type === 'text' || e.type === 'table' || selected.length === 1) {
          e.color = v;
        }
      } else if (k === 'fill') {
        if (e.type !== 'text' || selected.length === 1) {
          e.fill = v;
        }
      } else {
        e[k] = v;
      }

      // Fast in-place DOM preview
      const node = page.querySelector('[data-id="' + e.id + '"]');
      if (node) {
        if (k === 'color') {
          node.style.color = v;
          node.querySelectorAll('.c, .c *, th, td, span, div, p').forEach((child) => (child.style.color = v));
          if (e.type === 'table' && e.html) {
            const tmp = document.createElement('div');
            tmp.innerHTML = e.html;
            tmp.querySelectorAll('th, td').forEach((cell) => (cell.style.color = v));
            e.html = tmp.innerHTML;
          }
        } else if (k === 'fill') {
          node.style.background = v;
        } else if (k === 'font') {
          node.style.fontFamily = v;
          node.querySelectorAll('.c, .c *, th, td, span, div, p').forEach((child) => (child.style.fontFamily = v));
          if (e.type === 'table' && e.html) {
            const tmp = document.createElement('div');
            tmp.innerHTML = e.html;
            tmp.querySelectorAll('th, td').forEach((cell) => (cell.style.fontFamily = v));
            e.html = tmp.innerHTML;
          }
        } else if (k === 'size') {
          const numSize = parseFloat(v) || 14;
          e.size = numSize;
          node.style.fontSize = numSize + 'px';
          node.querySelectorAll('.c, .c *, th, td, div, span, p').forEach((child) => (child.style.fontSize = numSize + 'px'));
          if (e.type === 'table' && e.html) {
            const tmp = document.createElement('div');
            tmp.innerHTML = e.html;
            tmp.querySelectorAll('th, td').forEach((cell) => (cell.style.fontSize = numSize + 'px'));
            e.html = tmp.innerHTML;
          }
        } else if (k === 'bold') {
          const weight = v ? '800' : '400';
          node.style.fontWeight = weight;
          node.querySelectorAll('.c, .c *, th, td, div, span, p, b').forEach((child) => {
            child.style.fontWeight = weight;
          });
          if (e.type === 'table' && e.html) {
            const tmp = document.createElement('div');
            tmp.innerHTML = e.html;
            tmp.querySelectorAll('th, td').forEach((cell) => (cell.style.fontWeight = weight));
            e.html = tmp.innerHTML;
          }
        } else if (k === 'it') {
          const style = v ? 'italic' : 'normal';
          node.style.fontStyle = style;
          node.querySelectorAll('.c, .c *, th, td, div, span, p, i, em').forEach((child) => {
            child.style.fontStyle = style;
          });
          if (e.type === 'table' && e.html) {
            const tmp = document.createElement('div');
            tmp.innerHTML = e.html;
            tmp.querySelectorAll('th, td').forEach((cell) => (cell.style.fontStyle = style));
            e.html = tmp.innerHTML;
          }
        } else if (k === 'ul') {
          const dec = v ? 'underline' : 'none';
          node.style.textDecoration = dec;
          node.querySelectorAll('.c, .c *, th, td, div, span, p, u').forEach((child) => {
            child.style.textDecoration = dec;
          });
          if (e.type === 'table' && e.html) {
            const tmp = document.createElement('div');
            tmp.innerHTML = e.html;
            tmp.querySelectorAll('th, td').forEach((cell) => (cell.style.textDecoration = dec));
            e.html = tmp.innerHTML;
          }
        } else if (k === 'al') {
          node.style.textAlign = v;
          const justify = v === 'center' ? 'center' : (v === 'right' ? 'flex-end' : (v === 'justify' ? 'space-between' : 'flex-start'));
          node.querySelectorAll('.c, .c *, th, td, div, span').forEach((child) => {
            child.style.textAlign = v;
            if (child.style.display === 'flex' || window.getComputedStyle(child).display === 'flex') {
              child.style.justifyContent = justify;
            }
          });
          if (e.type === 'table' && e.html) {
            const tmp = document.createElement('div');
            tmp.innerHTML = e.html;
            tmp.querySelectorAll('th, td').forEach((cell) => (cell.style.textAlign = v));
            e.html = tmp.innerHTML;
          }
        } else if (k === 'tt') {
          node.style.textTransform = v || 'none';
          node.querySelectorAll('.c, .c *, th, td, div, span, p').forEach((child) => {
            child.style.textTransform = v || 'none';
          });
          if (e.type === 'table' && e.html) {
            const tmp = document.createElement('div');
            tmp.innerHTML = e.html;
            tmp.querySelectorAll('th, td').forEach((cell) => (cell.style.textTransform = v || 'none'));
            e.html = tmp.innerHTML;
          }
        } else if (k === 'ls') {
          const lsv = (v === undefined || v === '' || v === 'normal') ? 'normal' : (typeof v === 'number' ? `${v}px` : (String(v).endsWith('px') ? v : `${v}px`));
          e.ls = (v === 'normal' || v === '') ? 0 : parseFloat(v) || 0;
          node.style.letterSpacing = lsv;
          node.querySelectorAll('.c, .c *, th, td, div, span, p').forEach((child) => {
            child.style.letterSpacing = lsv;
          });
          if (e.type === 'table' && e.html) {
            const tmp = document.createElement('div');
            tmp.innerHTML = e.html;
            tmp.querySelectorAll('th, td').forEach((cell) => (cell.style.letterSpacing = lsv));
            e.html = tmp.innerHTML;
          }
        } else if (k === 'lh') {
          const lhv = (v === undefined || v === '' || v === 'normal') ? 'normal' : String(v);
          e.lh = lhv;
          node.style.lineHeight = lhv;
          node.querySelectorAll('.c, .c *, th, td, div, span, p').forEach((child) => {
            child.style.lineHeight = lhv;
          });
          if (e.type === 'table' && e.html) {
            const tmp = document.createElement('div');
            tmp.innerHTML = e.html;
            tmp.querySelectorAll('th, td').forEach((cell) => (cell.style.lineHeight = lhv));
            e.html = tmp.innerHTML;
          }
        } else if (k === 'bc') {
          node.style.borderColor = v;
        } else if (k === 'bw') {
          node.style.borderWidth = v + 'px';
        } else if (k === 'r') {
          node.style.borderRadius = v + 'px';
        } else if (k === 'op') {
          node.style.opacity = v;
        } else if (k === 'rot') {
          const deg = ((+v || 0) % 360 + 360) % 360;
          e.rot = deg;
          node.style.transform = `rotate(${deg}deg)`;
        } else if (k === 'grayscale') {
          const imgEl = node.querySelector('img');
          if (imgEl) imgEl.style.filter = v ? 'grayscale(100%)' : 'none';
        }
      }
    });

    sync();
    livePublishDesign();
    clearTimeout(T);
    T = setTimeout(snap, 50);
  }

  function tg(k) {
    const selected = E();
    if (!selected.length) return;
    const textEl = selected.find((x) => x.type === 'text') || selected[0];
    if (textEl) {
      const nextVal = textEl[k] ? 0 : 1;
      up(k, nextVal);
    }
  }

  // ==========================================================================
  // CANVA PRO COLOR PALETTE LOGIC
  // ==========================================================================
  let activeColorType = 'color'; // 'color' or 'fill'

  function getDocumentColors() {
    const set = new Set();
    els.forEach((e) => {
      if (e.color && typeof e.color === 'string' && e.color.startsWith('#')) set.add(e.color.toLowerCase());
      if (e.fill && typeof e.fill === 'string' && e.fill.startsWith('#')) set.add(e.fill.toLowerCase());
      if (e.bc && typeof e.bc === 'string' && e.bc.startsWith('#')) set.add(e.bc.toLowerCase());
    });
    ['#1e40af', '#fbbf24', '#ffffff', '#111111', '#64748b', '#2563eb', '#10b981'].forEach((c) => set.add(c));
    return Array.from(set).slice(0, 14);
  }

  const CANVA_DEFAULT_PALETTE = [
    '#000000', '#374151', '#6b7280', '#9ca3af', '#d1d5db', '#f3f4f6', '#ffffff',
    '#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16', '#10b981', '#06b6d4',
    '#0ea5e9', '#3b82f6', '#1d4ed8', '#6366f1', '#8b5cf6', '#a855f7', '#ec4899',
    '#78350f', '#b45309', '#1e3a8a', '#065f46', '#831843', '#881337', '#0f172a'
  ];

  function toggleColorPopup(type) {
    const pop = $('canva-color-popover');
    if (!pop) return;
    if (activeColorType === type && !pop.classList.contains('hide')) {
      closeColorPopup();
      return;
    }
    activeColorType = type;
    renderColorPopover();
    pop.classList.remove('hide');
  }

  function closeColorPopup() {
    const pop = $('canva-color-popover');
    if (pop) pop.classList.add('hide');
  }

  function renderColorPopover() {
    const title = $('popover-color-title');
    if (title) title.textContent = activeColorType === 'color' ? 'Text Color' : 'Fill Color';

    const selected = E();
    let cur = '#111111';
    if (activeColorType === 'color') {
      const textEl = selected.find((x) => x.type === 'text') || selected.find((x) => x.type === 'table') || selected[0];
      cur = (textEl && textEl.color) || '#111111';
    } else {
      const shapeEl = selected.find((x) => x.type !== 'text') || selected[0];
      cur = (shapeEl && shapeEl.fill && shapeEl.fill[0] === '#') ? shapeEl.fill : '#1e40af';
    }

    const hexLabel = $('custom-hex-label');
    if (hexLabel) hexLabel.textContent = cur.toUpperCase();
    const nativePicker = $('hidden-native-color-picker');
    if (nativePicker && cur.startsWith('#') && cur.length === 7) nativePicker.value = cur;

    const docGrid = $('document-colors-grid');
    if (docGrid) {
      docGrid.innerHTML = '';
      const docColors = getDocumentColors();
      docColors.forEach((hex) => {
        const btn = document.createElement('button');
        btn.className = 'swatch-btn';
        btn.style.background = hex;
        btn.title = hex;
        if (hex.toLowerCase() === cur.toLowerCase()) {
          btn.style.outline = '2px solid #000000';
          btn.style.outlineOffset = '2px';
        }
        btn.onclick = (e) => {
          e.stopPropagation();
          applyColor(hex);
        };
        docGrid.appendChild(btn);
      });
    }

    const defGrid = $('default-colors-grid');
    if (defGrid) {
      defGrid.innerHTML = '';
      CANVA_DEFAULT_PALETTE.forEach((hex) => {
        const btn = document.createElement('button');
        btn.className = 'swatch-btn';
        btn.style.background = hex;
        btn.title = hex;
        if (hex.toLowerCase() === cur.toLowerCase()) {
          btn.style.outline = '2px solid #000000';
          btn.style.outlineOffset = '2px';
        }
        btn.onclick = (e) => {
          e.stopPropagation();
          applyColor(hex);
        };
        defGrid.appendChild(btn);
      });
    }
  }

  function applyColor(hex) {
    if (activeColorType === 'color') {
      up('color', hex);
    } else {
      up('fill', hex);
    }
    renderColorPopover();
  }

  function openNativeColorPicker() {
    const nativePicker = $('hidden-native-color-picker');
    if (!nativePicker) return;
    nativePicker.oninput = (ev) => {
      applyColor(ev.target.value);
    };
    nativePicker.onchange = (ev) => {
      applyColor(ev.target.value);
    };
    nativePicker.click();
  }

  // Close color or spacing popover when clicking outside
  document.addEventListener('pointerdown', (ev) => {
    const pop = $('canva-color-popover');
    if (pop && !pop.classList.contains('hide')) {
      if (!pop.contains(ev.target) &&
          !($('btn-text-color') && $('btn-text-color').contains(ev.target)) &&
          !($('btn-fill-color') && $('btn-fill-color').contains(ev.target))) {
        closeColorPopup();
      }
    }
    const spPop = $('canva-spacing-popover');
    if (spPop && !spPop.classList.contains('hide')) {
      if (!spPop.contains(ev.target) &&
          !($('btn-text-spacing') && $('btn-text-spacing').contains(ev.target))) {
        closeSpacingPopup();
      }
    }
  });

  function put(t, o) {
    const n = (els.length % 8) * 14;
    const e = mk(t, Object.assign({ x: 180 + n, y: 300 + n }, o));
    els.push(e);
    sel = new Set([e.id]);
    render();
    snap();
  }

  function addImageToCanvas(src, defaultW = 160, defaultH = 100) {
    if (!src) return;
    const img = new Image();
    img.onload = () => {
      let w = defaultW;
      let h = defaultH;
      if (img.naturalWidth && img.naturalHeight) {
        const maxDim = 180;
        if (img.naturalWidth >= img.naturalHeight) {
          w = maxDim;
          h = Math.round((img.naturalHeight / img.naturalWidth) * maxDim);
        } else {
          h = maxDim;
          w = Math.round((img.naturalWidth / img.naturalHeight) * maxDim);
        }
      }
      put('img', { src, w: Math.max(30, w), h: Math.max(20, h) });
      toast('Image added to invoice canvas!');
    };
    img.onerror = () => {
      put('img', { src, w: defaultW, h: defaultH });
      toast('Image added to invoice canvas!');
    };
    img.src = src;
  }

  const TX = (s, o) => put('text', Object.assign({ text: 'Double-click to edit', h: s * 1.5, w: 300, size: s }, o));

  function add(k) {
    const actions = {
      rect: () => put('rect', { fill: '#000000', w: 200, h: 120 }),
      round: () => put('rect', { fill: '#06b6d4', w: 200, h: 120, r: 28 }),
      circle: () => put('circle', { fill: '#f59e0b', w: 120, h: 120 }),
      tri: () => put('tri', { fill: '#ef4444', w: 130, h: 120 }),
      star: () => put('star', { fill: '#eab308', w: 130, h: 125 }),
      line: () => put('line', { fill: '#111111', w: 300, h: 3 }),
      wave: () => put('wave', { fill: '#1e3a8a', w: 794, h: 110, x: 0, y: 1013, html: '1' }),
      wave2: () => put('wave', { fill: '#2563eb', w: 794, h: 110, x: 0, y: 1013, html: '2' }),
      table: () =>
        put('table', {
          w: 674,
          h: 140,
          size: 14,
          x: 60,
          y: 380,
          html: TBL([
            ['Item', '1', '100.00', '100.00'],
            ['Item', '2', '25.00', '50.00']
          ])
        }),
      h1: () => TX(40, { bold: 1, text: 'Add a heading' }),
      h2: () => TX(24, { bold: 1, text: 'Add a subheading' }),
      body: () => TX(16, { text: 'Add a little bit of body text' }),
      inv: () => TX(18, { text: 'Invoice #: 0001', w: 240 }),
      date: () => TX(18, { text: 'Date: 20 Oct 2026', w: 240 }),
      bill: () => TX(16, { text: 'BILL TO\nClient Name\nclient@email.com', h: 70 }),
      from: () => TX(16, { text: 'Your Company\n123 Street, City\nhello@company.com', h: 70 }),
      meta: () => {
        const g = uid++;
        put('rect', { fill: '#f8fafc', bw: 1, bc: '#cbd5e1', r: 6, w: 240, h: 72, g, x: 494, y: 130 });
        put('text', {
          text: 'INVOICE #: IN-TS-2026-0001\nDATE: 20 Oct 2026\nPAYMENT: CASH / PAID\nDUE: Immediate',
          size: 11,
          bold: 0,
          color: '#0f172a',
          w: 220,
          h: 60,
          x: 504,
          y: 136,
          g
        });
      },
      bank: () => {
        const bankName = store?.settings?.bankName || '-';
        const accNo = store?.settings?.bankAccountNumber || '-';
        const payee = store?.settings?.bankAccountName || '-';
        const g = uid++;
        put('rect', { fill: 'rgba(37,99,235,0.06)', bw: 1, bc: '#93c5fd', r: 6, w: 300, h: 76, g, x: 60, y: 880 });
        put('text', {
          text: `BANK PAYMENT DETAILS\nBank: ${bankName}\nAccount: ${accNo}\nPayee: ${payee}`,
          size: 11,
          bold: 0,
          color: '#1e3a8a',
          w: 280,
          h: 62,
          x: 70,
          y: 888,
          g
        });
      },
      terms: () => {
        const terms = (store?.settings?.termsList && store.settings.termsList.length ? store.settings.termsList : [
          '1. Goods once sold are not returnable after 7 days.',
          '2. Warranty covers manufacturing defects only.',
          '3. Physical damage and burn marks void warranty.'
        ]).join('\n');
        put('text', {
          text: `TERMS & CONDITIONS\n${terms}`,
          size: 10,
          color: '#475569',
          w: 420,
          h: 80,
          x: 60,
          y: 960
        });
      },
      logo: () => {
        const src = store?.settings?.logo || '/assets/logo.png';
        addImageToCanvas(src, 160, 60);
      },
      stamp: () => {
        const src = store?.settings?.stampUrl || '/assets/stamp.png';
        addImageToCanvas(src, 100, 100);
      },
      sig: () => {
        const src = store?.settings?.signatureUrl || '/assets/signature.png';
        addImageToCanvas(src, 120, 60);
      },
      foot: () => {
        panel('ft');
      },
      wm: () => {
        panel('wm');
      },
      total: () => {
        const g = uid++;
        put('rect', { fill: '#000000', w: 240, h: 56, r: 8, g, x: 494, y: 560 });
        put('text', { text: 'TOTAL: 0.00', size: 22, bold: 1, color: '#ffffff', w: 220, h: 30, x: 506, y: 574, g });
      },
      note: () => TX(13, { text: 'Thank you for your business! Payment due within 30 days.', color: '#666666', w: 500, h: 40 })
    };
    if (actions[k]) actions[k]();
  }

  function del() {
    els = els.filter((e) => !sel.has(e.id));
    sel.clear();
    render();
    snap();
  }

  function dup() {
    const n = E().map((e) => Object.assign({}, e, { id: uid++, x: e.x + 20, y: e.y + 20, g: 0 }));
    els.push(...n);
    sel = new Set(n.map((e) => e.id));
    render();
    snap();
  }

  function ord(d) {
    const L = E();
    if (!L.length) return;
    const r = els.filter((e) => !sel.has(e.id));
    d > 0 ? (els = r.concat(L)) : (els = L.concat(r));
    render();
    snap();
  }

  function group() {
    if (sel.size < 2) return toast('Shift-click 2+ items to group');
    const g = uid++;
    E().forEach((e) => (e.g = g));
    snap();
    toast('Grouped');
  }

  function ungroup() {
    E().forEach((e) => (e.g = 0));
    snap();
    toast('Ungrouped');
  }

  function al(k) {
    const L = E();
    if (!L.length) return;
    const m = L.length > 1;
    const b = m
      ? {
          x: Math.min(...L.map((e) => e.x)),
          y: Math.min(...L.map((e) => e.y)),
          r: Math.max(...L.map((e) => e.x + e.w)),
          b: Math.max(...L.map((e) => e.y + e.h))
        }
      : { x: 0, y: 0, r: 794, b: 1123 };
    L.forEach((e) => {
      if (k === 'l') e.x = b.x;
      if (k === 'c') e.x = b.x + (b.r - b.x - e.w) / 2;
      if (k === 'r') e.x = b.r - e.w;
      if (k === 't') e.y = b.y;
      if (k === 'm') e.y = b.y + (b.b - b.y - e.h) / 2;
      if (k === 'b') e.y = b.b - e.h;
    });
    render();
    snap();
  }

  const TBL = (r) =>
    '<table><tr><th>Description</th><th>Qty</th><th>Price</th><th>Total</th></tr>' +
    r.map((x) => '<tr>' + x.map((c) => '<td>' + c + '</td>').join('') + '</tr>').join('') +
    '</table>';

  function addRow() {
    const e = E()[0];
    if (!e || e.type !== 'table') return toast('Select an item table first');
    const t = document.createElement('div');
    t.innerHTML = e.html;
    const r = document.createElement('tr');
    r.innerHTML = '<td>Item</td><td>1</td><td>0.00</td><td>0.00</td>';
    const tblEl = t.querySelector('table');
    if (tblEl) tblEl.appendChild(r);
    e.html = t.innerHTML;
    e.h += 34;
    render();
    snap();
  }

  function calc() {
    const e = E()[0];
    if (!e || e.type !== 'table') return toast('Select an item table first');
    const t = document.createElement('div');
    t.innerHTML = e.html;
    let g = 0;
    t.querySelectorAll('tr').forEach((r, i) => {
      if (!i) return;
      const c = r.children;
      const v = (parseFloat(c[1].textContent) || 0) * (parseFloat(c[2].textContent) || 0);
      c[3].textContent = v.toFixed(2);
      g += v;
    });
    e.html = t.innerHTML;
    render();
    snap();
    toast('Grand total: ' + g.toFixed(2));
  }

  const handleUploadImageFile = async (f) => {
    if (!f) return;
    toast('Compressing image...');
    const dataUrl = await compressImageFile(f, 800, 800, 0.85);
    if (!dataUrl) {
      toast('Failed to process image');
      return;
    }
    ups.unshift(dataUrl);
    if (!store.settings) store.settings = {};
    if (!store.settings.invoiceCustomizer) store.settings.invoiceCustomizer = {};
    if (!Array.isArray(store.settings.invoiceCustomizer.uploadsLibrary)) {
      store.settings.invoiceCustomizer.uploadsLibrary = [];
    }
    const newAsset = {
      id: `upl-${Date.now()}`,
      name: f.name ? f.name.replace(/\.[^/.]+$/, '') : 'Uploaded Image',
      src: dataUrl,
      addedAt: new Date().toISOString()
    };
    store.settings.invoiceCustomizer.uploadsLibrary.unshift(newAsset);
    if (typeof store.persist === 'function') {
      store.persist(false, 'Upload image to beta library', true);
    }
    addImageToCanvas(dataUrl);
    panel('up', 1);
    toast('Image compressed & saved to cloud!');
  };

  const fileInput = $('f');
  if (fileInput) {
    fileInput.onchange = (ev) => {
      const f = ev.target.files[0];
      if (f) handleUploadImageFile(f);
      ev.target.value = '';
    };
  }

  const keyHandler = (ev) => {
    const a = document.activeElement;
    if (a && (a.isContentEditable || a.tagName === 'INPUT' || a.tagName === 'SELECT')) return;
    const k = ev.key.toLowerCase();
    const c = ev.ctrlKey || ev.metaKey;
    if (k === 'escape' && isCustomizerFs) {
      setFullScreen(false);
    } else if (k === 'delete' || k === 'backspace') del();
    else if (c && k === 'z') {
      ev.preventDefault();
      ev.stopPropagation();
      ev.shiftKey ? redo() : undo();
    } else if (c && k === 'y') {
      ev.preventDefault();
      ev.stopPropagation();
      redo();
    } else if (c && k === 'b') {
      ev.preventDefault();
      tg('bold');
    } else if (c && k === 'i') {
      ev.preventDefault();
      tg('it');
    } else if (c && k === 'u') {
      ev.preventDefault();
      tg('ul');
    } else if (c && k === 'd') {
      ev.preventDefault();
      dup();
    } else if (c && k === 'g') {
      ev.preventDefault();
      group();
    } else if (k.startsWith('arrow') && sel.size) {
      ev.preventDefault();
      const s = ev.shiftKey ? 10 : 1;
      E().forEach((e) => {
        if (k === 'arrowleft') e.x -= s;
        if (k === 'arrowright') e.x += s;
        if (k === 'arrowup') e.y -= s;
        if (k === 'arrowdown') e.y += s;
      });
      render();
      snap();
    }
  };

  addEventListener('keydown', keyHandler);
  addEventListener('resize', fit);

  // Undo & Redo Top Bar Button Listeners
  const undoBtn = container.querySelector('#btn-undo') || $('btn-undo');
  if (undoBtn) {
    undoBtn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      undo();
    };
  }
  const redoBtn = container.querySelector('#btn-redo') || $('btn-redo');
  if (redoBtn) {
    redoBtn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      redo();
    };
  }

  // Full Screen toggle handling
  const fsBtn = container.querySelector('#btn-fullscreen');
  const designerApp = container.querySelector('.inv-designer-app');

  let isCustomizerFs = false;

  function updateFsBtnUI(isFs) {
    if (!fsBtn) return;
    if (isFs) {
      fsBtn.innerHTML = `Exit Full Screen`;
      fsBtn.style.background = 'rgba(255,255,255,0.38)';
    } else {
      fsBtn.innerHTML = `Full Screen`;
      fsBtn.style.background = '';
    }
  }

  function setFullScreen(enable) {
    if (!designerApp) return;
    isCustomizerFs = Boolean(enable);
    designerApp.classList.toggle('is-fullscreen', isCustomizerFs);
    updateFsBtnUI(isCustomizerFs);
    if (isCustomizerFs) {
      try {
        if (!document.fullscreenElement && designerApp.requestFullscreen) {
          designerApp.requestFullscreen().catch(() => {});
        }
      } catch (_) {}
    } else {
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      } catch (_) {}
    }
    setTimeout(fit, 80);
  }

  function toggleFullScreen() {
    setFullScreen(!isCustomizerFs);
  }

  if (fsBtn) {
    fsBtn.onclick = toggleFullScreen;
  }

  window._invDesignerCleanup = () => {
    removeEventListener('keydown', keyHandler);
    removeEventListener('resize', fit);
  };

  // Expose methods to window so inline onclick handlers work smoothly

  // Templates
  const IT = TBL([
    ['Website design', '1', '500.00', '500.00'],
    ['Logo & branding', '1', '250.00', '250.00'],
    ['Hosting (12 mo)', '12', '10.00', '120.00']
  ]);
  const T_ = (x, y, w, h, text, size, color, bold, o) =>
    mk('text', Object.assign({ x, y, w, h, text, size, color: color || '#111111', bold: bold ? 1 : 0 }, o));
  const R_ = (x, y, w, h, fill, r, o) => mk('rect', Object.assign({ x, y, w, h, fill, r: r || 0 }, o));
  const TB = (x, y, w, h, s) => mk('table', { x, y, w, h, size: s || 14, html: IT });

  const GI = [
    ['CAT 6 Cables [M] 1M', '240.00'],
    ['CAT 6 Cables [G] 1M', '790.00'],
    ['Network Point', '5,500.00'],
    ['0.65 KVA UPS', '12,800.00'],
    ['Vehicle GPS System [HIGHEND] (06M)', '10,990.00'],
    ['Vehicle GPS System [HIGHEND] (06M)', '10,990.00'],
    ['Vehicle GPS System [HIGHEND] (06M)', '10,990.00'],
    ['Vehicle GPS System [NORMAL] (02M)', '7,990.00'],
    ['EZVIZ H5 4G (3MP,4mm)', '26,490.00'],
    ['SATA SSD Hard Disk 128GB (2Y)', '14,990.00'],
    ['ITECH Triple Lens WiFi Camera V380 Pro (02Y)', '16,190.00'],
    ['ITECH Outdoor 12V 2A Power Supply (06M)', '990.00'],
    ['ITECH WiFi NVR (01Y)', '30,500.00'],
    ['WiFi 5 Lens Camera (01Y)', '16,190.00'],
    ['ITECH Triple Lens WiFi Camera V380 Pro (02Y)', '16,190.00']
  ];

  const TT =
    '<table style="font-size:11px"><tr>' +
    [
      'No|6',
      'Item Description|38',
      'Unit Price (LKR)|15',
      'Discount Amount (LKR)|15',
      'Qty|8',
      'Amount (LKR)|18'
    ]
      .map((h) => {
        const [n, w] = h.split('|');
        return `<th style="background:#1e3a8a;color:#fff;text-align:center;border:1px solid #fff;padding:4px;width:${w}%">${n}</th>`;
      })
      .join('') +
    '</tr>' +
    GI.map((g, i) => {
      const c = 'border:1px solid #cbd5e1;padding:4px;';
      return `<tr><td style="${c}text-align:center">${i + 1}</td><td style="${c}">${g[0]}</td><td style="${c}text-align:right">${g[1]}</td><td style="${c}text-align:center">-</td><td style="${c}text-align:center">1</td><td style="${c}text-align:right">${g[1]}</td></tr>`;
    }).join('') +
    '</table>';

  const ls = getLiveSettings(store);
  const N = '#1e3a8a';
  const LB = '#e0edfb';
  const TT_TERMS = ls.terms;
  const TT_BRANDS =
    'HP   ·   DELL   ·   acer   ·   msi   ·   HIKVISION EZVIZ   ·   AVTECH   ·   Canon EPSON   ·   SanDisk SAMSUNG';
  const GOLD = 'linear-gradient(135deg,#f6d365,#c9a227)';

  const TBL_TT = (headerBg, headerColor, borderColor, altRowBg, textColor, customWidth) =>
    '<table style="font-size:11px;border-collapse:collapse;width:100%;color:' +
    (textColor || '#1f2937') +
    '"><tr>' +
    [
      'No|6',
      'Item Description|38',
      'Unit Price (LKR)|15',
      'Discount Amount (LKR)|15',
      'Qty|8',
      'Amount (LKR)|18'
    ]
      .map((h) => {
        const [n, w] = h.split('|');
        return `<th style="background:${headerBg};color:${headerColor};text-align:center;border:1px solid ${borderColor};padding:4px;width:${w}%">${n}</th>`;
      })
      .join('') +
    '</tr>' +
    GI.map((g, i) => {
      const c = `border:1px solid ${borderColor};padding:4px;`;
      const bg = altRowBg && i % 2 ? `background:${altRowBg};` : '';
      return `<tr style="${bg}"><td style="${c}text-align:center">${i + 1}</td><td style="${c}">${g[0]}</td><td style="${c}text-align:right">${g[1]}</td><td style="${c}text-align:center">-</td><td style="${c}text-align:center">1</td><td style="${c}text-align:right">${g[1]}</td></tr>`;
    }).join('') +
    '</table>';

  const TBL_OFFICIAL_A4 =
    '<table style="font-size:9pt;border-collapse:collapse;table-layout:fixed;width:100%;color:#000000;font-family:Arial,Helvetica,sans-serif;">' +
    '<thead><tr style="height:32px;background:#dbeafe;">' +
    '<th style="width:5.5%;font-weight:900;font-size:8.5pt;color:#000000;text-align:center;padding:0 2px;vertical-align:middle;line-height:1.2;border:1px solid #93c5fd;background:#dbeafe;">No</th>' +
    '<th style="width:39%;font-weight:900;font-size:8.5pt;color:#000000;text-align:center;padding:0 4px;vertical-align:middle;line-height:1.2;border:1px solid #93c5fd;background:#dbeafe;">Item Description</th>' +
    '<th style="width:12%;font-weight:900;font-size:8.5pt;color:#000000;text-align:center;padding:0 4px;vertical-align:middle;line-height:1.2;border:1px solid #93c5fd;background:#dbeafe;">Unit Price (LKR)</th>' +
    '<th style="width:8%;font-weight:900;font-size:8.5pt;color:#000000;text-align:center;padding:0 2px;vertical-align:middle;line-height:1.2;border:1px solid #93c5fd;background:#dbeafe;">War.</th>' +
    '<th style="width:14%;font-weight:900;font-size:8.5pt;color:#000000;text-align:center;padding:0 4px;vertical-align:middle;line-height:1.1;border:1px solid #93c5fd;background:#dbeafe;">Discount Amount<br>(LKR)</th>' +
    '<th style="width:7.5%;font-weight:900;font-size:8.5pt;color:#000000;text-align:center;padding:0 2px;vertical-align:middle;line-height:1.2;border:1px solid #93c5fd;background:#dbeafe;">Qty</th>' +
    '<th style="width:14%;font-weight:900;font-size:8.5pt;color:#000000;text-align:center;padding:0 4px;vertical-align:middle;line-height:1.2;border:1px solid #93c5fd;background:#dbeafe;">Line Total (LKR)</th>' +
    '</tr></thead><tbody>' +
    GI.map((g, i) => {
      const c = 'border:1px solid #c9d3e6;padding:0 4px;height:23px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:9pt;color:#000000;background:#ffffff;';
      const shortW = formatShortWarranty('', g[0]);
      return `<tr><td style="${c}text-align:center">${i + 1}</td><td style="${c}text-align:left">${g[0]}</td><td style="${c}text-align:right">${g[1]}</td><td style="${c}text-align:center">${shortW}</td><td style="${c}text-align:right">-</td><td style="${c}text-align:center">1</td><td style="${c}text-align:right">${g[1]}</td></tr>`;
    }).join('') +
    '</tbody></table>';

  const getOfficialSampleTemplate = () => getBetaTemplateElements('Nintavur Chess Union Bill', store);

  function ensureTotalsParity(list) {
    if (!Array.isArray(list) || list.length === 0) return list;

    // Check if this is an official-style template
    const hasAdvance = list.some(e => e.type === 'text' && ((e.text || '').includes('Advance Payment') || (e.text || '').includes('Balance Payment')));
    const hasOfficialTable = list.some(e => e.type === 'table' && (e.html || '').includes('CAT 6 Cables'));
    if (!hasAdvance && !hasOfficialTable) return list;

    // 4. Ensure Grand Total Blue Pill Rect exists behind grand total text if missing
    const totalIdx = list.findIndex(e => e.type === 'text' && ((e.text || '').includes('TOTAL (LKR)') || (e.text || '').includes('INVOICE TOTAL')));
    let pillRect = list.find(e => e.type === 'rect' && e.y >= 700 && e.y <= 780 && e.x >= 340 && e.w >= 300);

    if (!pillRect && totalIdx !== -1) {
      const totEl = list[totalIdx];
      const nextId = (typeof uid !== 'undefined' ? uid++ : Date.now());
      pillRect = {
        type: 'rect',
        id: nextId,
        x: totEl.x || 383,
        y: totEl.y || 730,
        w: 375,
        h: totEl.h || 44,
        r: 22,
        fill: '#93c5fd',
        bw: 0,
        op: 1
      };
      list.splice(totalIdx, 0, pillRect);
    }

    return list;
  }

  const TPL = {};

  let currentTplName = 'Nintavur Chess Union Bill';

  function updateHeaderCurrentTemplate() {
    const el = $('beta-current-template-name');
    if (el) {
      el.textContent = currentTplName || 'Nintavur Chess Union Bill';
      el.title = `Currently editing: ${currentTplName || 'Nintavur Chess Union Bill'}`;
    }
  }

  let customTemplates = {};

  const LEGACY_TEMPLATE_NAMES = new Set([
    'Official Authentic A4 Print',
    'Official A4 Print',
    'Official A4 Print (Authentic)',
    'TECH TRIBE OFFICIAL (Final)',
    'TECH TRIBE OFFICIAL',
    'TECH TRIBE (Quotation)',
    'Final Template 20/10/2026',
    'sample',
    'Sample',
    'Blank Page'
  ]);

  function syncAllCustomTemplates() {
    let hasChanges = false;
    try {
      customTemplates = {};
      Object.keys(TPL).forEach(k => delete TPL[k]);
      TPL['Nintavur Chess Union Bill'] = () => getBetaTemplateElements('Nintavur Chess Union Bill', store);
      customTemplates['Nintavur Chess Union Bill'] = getBetaTemplateElements('Nintavur Chess Union Bill', store);

      if (store?.settings) {
        if (store.settings.betaInvoiceTemplates && typeof store.settings.betaInvoiceTemplates === 'object') {
          Object.keys(store.settings.betaInvoiceTemplates).forEach(k => {
            if (LEGACY_TEMPLATE_NAMES.has(k)) {
              delete store.settings.betaInvoiceTemplates[k];
              hasChanges = true;
            } else if (Array.isArray(store.settings.betaInvoiceTemplates[k]) && store.settings.betaInvoiceTemplates[k].length > 0) {
              customTemplates[k] = JSON.parse(JSON.stringify(store.settings.betaInvoiceTemplates[k]));
              TPL[k] = () => JSON.parse(JSON.stringify(customTemplates[k]));
            }
          });
        }
        if (!store.settings.activeBetaTemplate || LEGACY_TEMPLATE_NAMES.has(store.settings.activeBetaTemplate)) {
          store.settings.activeBetaTemplate = 'Nintavur Chess Union Bill';
          store.settings.activeBetaDesign = JSON.parse(JSON.stringify(customTemplates['Nintavur Chess Union Bill']));
          hasChanges = true;
        }
      }
      try {
        if (LEGACY_TEMPLATE_NAMES.has(localStorage.getItem('inv-design-tpl'))) {
          localStorage.removeItem('inv-design');
          localStorage.setItem('inv-design-tpl', 'Nintavur Chess Union Bill');
        }
      } catch (_) {}
    } catch (err) {
      console.error('Failed to sync custom beta templates:', err);
    }
    return hasChanges;
  }

  syncAllCustomTemplates();

  function saveCustomTemplates() {
    livePublishTemplates();
    try {
      localStorage.setItem('inv-custom-templates', JSON.stringify(customTemplates));
    } catch (_) {}
    if (store?.settings) {
      store.settings.betaInvoiceTemplates = JSON.parse(JSON.stringify(customTemplates));
      if (currentTplName && customTemplates[currentTplName]) {
        store.settings.activeBetaDesign = JSON.parse(JSON.stringify(customTemplates[currentTplName]));
        store.settings.activeBetaTemplate = currentTplName;
        store.settings.activeBetaDesignUpdatedAt = Date.now();
      }
      if (typeof store.syncBetaTemplatesToCustomTemplates === 'function') {
        store.syncBetaTemplatesToCustomTemplates(false);
      }
      try {
        const sysId = store.activeSystem || 'solutions';
        localStorage.setItem(`tt_local_settings_${sysId}`, JSON.stringify(store.settings));
      } catch (_) {}
      if (typeof store.persist === 'function') {
        store.persist(false, 'Update beta invoice templates', true);
      }
    }
  }

  function getTplElements(n, forceFresh = false) {
    if (!forceFresh && n === currentTplName && Array.isArray(els) && els.length > 0) {
      return JSON.parse(JSON.stringify(els));
    }
    let res = [];
    if (customTemplates[n]) {
      res = JSON.parse(JSON.stringify(customTemplates[n]));
    } else if (store?.settings?.betaInvoiceTemplates && store.settings.betaInvoiceTemplates[n]) {
      res = JSON.parse(JSON.stringify(store.settings.betaInvoiceTemplates[n]));
    } else if (typeof TPL[n] === 'function') {
      res = TPL[n]();
    } else if (Array.isArray(TPL[n])) {
      res = JSON.parse(JSON.stringify(TPL[n]));
    }
    return ensureTotalsParity(Array.isArray(res) ? res : []);
  }

  function getRecentTpls() {
    try {
      const raw = localStorage.getItem('inv-recent-tpls');
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr) && arr.length > 0) {
          const valid = arr.filter(k => TPL[k] && !(store?.isTemplateDeleted && store.isTemplateDeleted(k)));
          if (valid.length > 0) return valid;
        }
      }
    } catch (_) {}
    const def = [];
    if (TPL['Official Authentic A4 Print']) def.push('Official Authentic A4 Print');
    const remaining = Object.keys(TPL).filter(k => k !== 'Official Authentic A4 Print' && !(store?.isTemplateDeleted && store.isTemplateDeleted(k)));
    if (remaining.length > 0) def.push(remaining[0]);
    return def;
  }

  function recordRecentTpl(n) {
    if (!n) return;
    try {
      let recents = getRecentTpls().filter(k => k !== n);
      recents.unshift(n);
      recents = recents.slice(0, 12);
      localStorage.setItem('inv-recent-tpls', JSON.stringify(recents));
    } catch (_) {}
  }

  function loadT(n) {
    if (!TPL[n]) return;
    const freshEls = getTplElements(n, true);
    currentTplName = n;
    updateHeaderCurrentTemplate();
    els = freshEls;
    sel.clear();
    uid = Math.max(1000, ...els.map((e) => +e.id || 0)) + 1;
    const now = Date.now();
    if (store?.settings) {
      store.settings.activeBetaTemplate = n;
      store.settings.activeBetaDesign = JSON.parse(JSON.stringify(els));
      store.settings.activeBetaDesignUpdatedAt = now;
      if (!store.settings.invoiceCustomizer) store.settings.invoiceCustomizer = {};
      store.settings.invoiceCustomizer.canvasElements = store.settings.activeBetaDesign;
      if (store.settings.betaInvoiceTemplates) {
        store.settings.betaInvoiceTemplates[n] = JSON.parse(JSON.stringify(els));
      }
      try {
        const sysId = store.activeSystem || 'solutions';
        localStorage.setItem(`tt_local_settings_${sysId}`, JSON.stringify(store.settings));
      } catch (_) {}
    }
    try {
      localStorage.setItem('inv-design', JSON.stringify(els));
      localStorage.setItem('inv-design-tpl', n);
      localStorage.setItem('inv-design-time', String(now));
      if (typeof customTemplates === 'object' && customTemplates) {
        customTemplates[n] = JSON.parse(JSON.stringify(els));
        localStorage.setItem('inv-custom-templates', JSON.stringify(customTemplates));
      }
    } catch (_) {}
    render();
    snap();
    renderTplPanel();
    toast('Loaded: ' + n);
    if (window.innerWidth < 760) panel(null);
  }

  function cloneTpl(k) {
    let baseName = k + ' (Copy)';
    let newName = baseName;
    let count = 2;
    while (TPL[newName]) {
      newName = `${k} (Copy ${count++})`;
    }
    const templateData = JSON.parse(JSON.stringify(getTplElements(k)));
    customTemplates[newName] = JSON.parse(JSON.stringify(templateData));
    TPL[newName] = () => JSON.parse(JSON.stringify(customTemplates[newName]));
    currentTplName = newName;
    updateHeaderCurrentTemplate();

    // Switch active canvas completely to the new clone
    els = JSON.parse(JSON.stringify(templateData));
    uid = Math.max(1000, ...els.map((e) => +e.id || 0)) + 1;
    sel.clear();

    const now = Date.now();
    try {
      localStorage.setItem('inv-design', JSON.stringify(templateData));
      localStorage.setItem('inv-design-tpl', newName);
      localStorage.setItem('inv-design-time', String(now));
      localStorage.setItem('inv-custom-templates', JSON.stringify(customTemplates));
    } catch (_) {}
    if (store?.settings) {
      store.settings.activeBetaTemplate = newName;
      store.settings.activeBetaDesign = JSON.parse(JSON.stringify(templateData));
      store.settings.activeBetaDesignUpdatedAt = now;
      if (!store.settings.betaInvoiceTemplates) store.settings.betaInvoiceTemplates = {};
      store.settings.betaInvoiceTemplates[newName] = JSON.parse(JSON.stringify(templateData));
      if (store.settings.deletedIds) {
        delete store.settings.deletedIds[`tpl:${newName}`];
        delete store.settings.deletedIds[`tpl:${newName.replace(/[.#$\[\]\/]/g, '_')}`];
      }
    }
    if (store?.markTemplateSaved) store.markTemplateSaved(newName);
    saveCustomTemplates();
    render();
    snap();
    renderTplPanel();
    toast('Cloned template: ' + newName);
  }

  // ==========================================================================
  // CROSS-TEMPLATE COMPARE & SYNC ENGINE (APPROACH A)
  // ==========================================================================
  const selectedTplKeys = new Set();

  function computeTemplateDiff(sourceEls, targetEls, sourceName, targetName) {
    const diffs = [];
    let diffIdCounter = 1;

    const isTargetNoSeal = (targetName || '').toLowerCase().includes('no seal') || 
                           (targetName || '').toLowerCase().includes('no stamp') || 
                           (targetName || '').toLowerCase().includes('without seal') ||
                           (targetName || '').toLowerCase().includes('without stamp');

    const isTableEl = (e) => e && (e.type === 'table' || e.type === 'tbl');
    const isStampEl = (e) => e && e.type === 'img' && (e.src?.includes('stamp') || e.src?.includes('excel_invoice_img_2'));
    const isSigImgEl = (e) => e && e.type === 'img' && (e.src?.includes('signature') || e.src?.includes('excel_invoice_img_3'));
    const isSigTxtEl = (e) => e && e.type === 'text' && (e.text?.includes('Authorized Signature') || e.text?.includes('Issued By'));
    const isWatermarkEl = (e) => e && e.type === 'img' && e.src?.includes('watermark');
    const isFooterEl = (e) => e && e.type === 'img' && (e.src?.includes('footer') || e.src?.includes('invoice_footer'));
    const isBankText = (e) => e && e.type === 'text' && (e.text?.includes('Bank of Ceylon') || e.text?.includes('7029517') || (e.text?.includes('Bank') && e.text?.includes('Account')));
    const isTermsText = (e) => e && e.type === 'text' && (e.text?.includes('Terms & Conditions') || e.text?.includes('Conditions') || e.text?.includes('Cheques'));

    // 1. Items Table Diff
    const srcTbl = sourceEls.find(isTableEl);
    const tgtTbl = targetEls.find(isTableEl);
    if (srcTbl && tgtTbl) {
      const extractBg = (tbl) => {
        if (tbl.headerBg) return tbl.headerBg;
        if (tbl.html) {
          const m = tbl.html.match(/background:\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\))/i);
          if (m && m[1]) return m[1];
        }
        return '#dbeafe';
      };
      const srcBg = extractBg(srcTbl);
      const tgtBg = extractBg(tgtTbl);
      if (srcBg.toLowerCase() !== tgtBg.toLowerCase()) {
        diffs.push({
          id: `diff_${diffIdCounter++}`,
          category: 'style',
          categoryLabel: 'Table Style',
          title: 'Table Header Color',
          desc: `Update header background color to match source`,
          sourceVal: srcBg,
          targetVal: tgtBg,
          isColor: true,
          defaultChecked: true,
          apply: (els) => {
            const t = els.find(isTableEl);
            if (t) {
              t.headerBg = srcBg;
              if (t.html) {
                t.html = t.html.replace(/background:\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\))/gi, `background: ${srcBg}`);
              }
            }
          }
        });
      }

      const srcFont = srcTbl.font || 'Arial, Helvetica, sans-serif';
      const tgtFont = tgtTbl.font || 'Arial, Helvetica, sans-serif';
      if (srcFont !== tgtFont) {
        diffs.push({
          id: `diff_${diffIdCounter++}`,
          category: 'style',
          categoryLabel: 'Table Style',
          title: 'Table Font Family',
          desc: `Change table font from "${tgtFont}" to "${srcFont}"`,
          sourceVal: srcFont,
          targetVal: tgtFont,
          defaultChecked: true,
          apply: (els) => {
            const t = els.find(isTableEl);
            if (t) t.font = srcFont;
          }
        });
      }

      const srcSize = srcTbl.size || '9pt';
      const tgtSize = tgtTbl.size || '9pt';
      if (srcSize !== tgtSize) {
        diffs.push({
          id: `diff_${diffIdCounter++}`,
          category: 'style',
          categoryLabel: 'Table Style',
          title: 'Table Font Size',
          desc: `Change table font size from "${tgtSize}" to "${srcSize}"`,
          sourceVal: srcSize,
          targetVal: tgtSize,
          defaultChecked: true,
          apply: (els) => {
            const t = els.find(isTableEl);
            if (t) t.size = srcSize;
          }
        });
      }

      if (Array.isArray(srcTbl.colWidths) && srcTbl.colWidths.length > 0 &&
          JSON.stringify(srcTbl.colWidths) !== JSON.stringify(tgtTbl.colWidths || [])) {
        diffs.push({
          id: `diff_${diffIdCounter++}`,
          category: 'layout',
          categoryLabel: 'Table Layout',
          title: 'Column Widths & Proportions',
          desc: `Synchronize column proportions with source layout`,
          sourceVal: srcTbl.colWidths.join(', '),
          targetVal: (tgtTbl.colWidths || []).join(', ') || 'Default',
          defaultChecked: true,
          apply: (els) => {
            const t = els.find(isTableEl);
            if (t) t.colWidths = JSON.parse(JSON.stringify(srcTbl.colWidths));
          }
        });
      }
    }

    // 2. Official Stamp / Seal
    const srcStamp = sourceEls.find(isStampEl);
    const tgtStamp = targetEls.find(isStampEl);
    if (srcStamp && !tgtStamp) {
      diffs.push({
        id: `diff_${diffIdCounter++}`,
        category: 'component',
        categoryLabel: 'Component',
        title: 'Official Stamp / Seal',
        desc: `Present in source but excluded in target`,
        sourceVal: 'Included',
        targetVal: 'Excluded',
        isSealOrSig: true,
        defaultChecked: false,
        apply: (els) => {
          if (!els.some(isStampEl)) {
            els.push(JSON.parse(JSON.stringify(srcStamp)));
          }
        }
      });
    } else if (!srcStamp && tgtStamp) {
      diffs.push({
        id: `diff_${diffIdCounter++}`,
        category: 'component',
        categoryLabel: 'Component',
        title: 'Remove Stamp / Seal',
        desc: `Exclude official seal to match source`,
        sourceVal: 'Excluded',
        targetVal: 'Included',
        isSealOrSig: true,
        defaultChecked: isTargetNoSeal,
        apply: (els) => {
          const idx = els.findIndex(isStampEl);
          if (idx !== -1) els.splice(idx, 1);
        }
      });
    }

    // 3. Authorized Signature
    const srcSigImg = sourceEls.find(isSigImgEl);
    const tgtSigImg = targetEls.find(isSigImgEl);
    const srcSigTxt = sourceEls.find(isSigTxtEl);
    const tgtSigTxt = targetEls.find(isSigTxtEl);

    if (srcSigImg && !tgtSigImg) {
      diffs.push({
        id: `diff_${diffIdCounter++}`,
        category: 'component',
        categoryLabel: 'Component',
        title: 'Authorized Signature',
        desc: `Signature is present in source but excluded in target`,
        sourceVal: 'Included',
        targetVal: 'Excluded',
        isSealOrSig: true,
        defaultChecked: false,
        apply: (els) => {
          if (!els.some(isSigImgEl)) {
            els.push(JSON.parse(JSON.stringify(srcSigImg)));
          }
          if (srcSigTxt && !els.some(isSigTxtEl)) {
            els.push(JSON.parse(JSON.stringify(srcSigTxt)));
          }
        }
      });
    } else if (!srcSigImg && tgtSigImg) {
      diffs.push({
        id: `diff_${diffIdCounter++}`,
        category: 'component',
        categoryLabel: 'Component',
        title: 'Remove Signature',
        desc: `Exclude signature to match source`,
        sourceVal: 'Excluded',
        targetVal: 'Included',
        isSealOrSig: true,
        defaultChecked: isTargetNoSeal,
        apply: (els) => {
          const idx = els.findIndex(isSigImgEl);
          if (idx !== -1) els.splice(idx, 1);
          const idx2 = els.findIndex(isSigTxtEl);
          if (idx2 !== -1) els.splice(idx2, 1);
        }
      });
    }

    // 4. Bank Account Details
    const srcBank = sourceEls.find(isBankText);
    const tgtBank = targetEls.find(isBankText);
    if (srcBank && tgtBank) {
      if ((srcBank.text || '').trim() !== (tgtBank.text || '').trim()) {
        diffs.push({
          id: `diff_${diffIdCounter++}`,
          category: 'content',
          categoryLabel: 'Bank Info',
          title: 'Bank Account Information',
          desc: `Update account numbers and branch details`,
          sourceVal: (srcBank.text || '').slice(0, 36) + '...',
          targetVal: (tgtBank.text || '').slice(0, 36) + '...',
          defaultChecked: true,
          apply: (els) => {
            const b = els.find(isBankText);
            if (b) b.text = srcBank.text;
          }
        });
      }
      if (srcBank.color !== tgtBank.color || srcBank.size !== tgtBank.size || srcBank.font !== tgtBank.font) {
        diffs.push({
          id: `diff_${diffIdCounter++}`,
          category: 'style',
          categoryLabel: 'Bank Style',
          title: 'Bank Details Typography',
          desc: `Sync font family, size, and text color`,
          sourceVal: `${srcBank.font || 'Default'} · ${srcBank.size || 10}px · ${srcBank.color || '#000'}`,
          targetVal: `${tgtBank.font || 'Default'} · ${tgtBank.size || 10}px · ${tgtBank.color || '#000'}`,
          defaultChecked: true,
          apply: (els) => {
            const b = els.find(isBankText);
            if (b) {
              b.font = srcBank.font;
              b.size = srcBank.size;
              b.color = srcBank.color;
              b.bold = srcBank.bold;
            }
          }
        });
      }
    }

    // 5. Terms & Conditions
    const srcTerms = sourceEls.find(isTermsText);
    const tgtTerms = targetEls.find(isTermsText);
    if (srcTerms && tgtTerms) {
      if ((srcTerms.text || '').trim() !== (tgtTerms.text || '').trim()) {
        diffs.push({
          id: `diff_${diffIdCounter++}`,
          category: 'content',
          categoryLabel: 'Terms',
          title: 'Terms & Conditions Clauses',
          desc: `Update terms clauses to match source text`,
          sourceVal: (srcTerms.text || '').slice(0, 40) + '...',
          targetVal: (tgtTerms.text || '').slice(0, 40) + '...',
          defaultChecked: true,
          apply: (els) => {
            const t = els.find(isTermsText);
            if (t) t.text = srcTerms.text;
          }
        });
      }
      if (srcTerms.color !== tgtTerms.color || srcTerms.size !== tgtTerms.size || srcTerms.font !== tgtTerms.font) {
        diffs.push({
          id: `diff_${diffIdCounter++}`,
          category: 'style',
          categoryLabel: 'Terms Style',
          title: 'Terms Typography & Color',
          desc: `Sync font family, size, and color for terms`,
          sourceVal: `${srcTerms.font || 'Default'} · ${srcTerms.size || 9}px · ${srcTerms.color || '#000'}`,
          targetVal: `${tgtTerms.font || 'Default'} · ${tgtTerms.size || 9}px · ${tgtTerms.color || '#000'}`,
          defaultChecked: true,
          apply: (els) => {
            const t = els.find(isTermsText);
            if (t) {
              t.font = srcTerms.font;
              t.size = srcTerms.size;
              t.color = srcTerms.color;
            }
          }
        });
      }
    }

    // 6. Watermark
    const srcWm = sourceEls.find(isWatermarkEl);
    const tgtWm = targetEls.find(isWatermarkEl);
    if (srcWm && !tgtWm) {
      diffs.push({
        id: `diff_${diffIdCounter++}`,
        category: 'component',
        categoryLabel: 'Watermark',
        title: 'Background Watermark Layer',
        desc: `Add subtle background watermark to target`,
        sourceVal: 'Included',
        targetVal: 'None',
        defaultChecked: true,
        apply: (els) => {
          if (!els.some(isWatermarkEl)) els.unshift(JSON.parse(JSON.stringify(srcWm)));
        }
      });
    }

    // 7. Footer Banner
    const srcFooter = sourceEls.find(isFooterEl);
    const tgtFooter = targetEls.find(isFooterEl);
    if (srcFooter && !tgtFooter) {
      diffs.push({
        id: `diff_${diffIdCounter++}`,
        category: 'component',
        categoryLabel: 'Footer',
        title: 'Footer Brand Banner',
        desc: `Add official partner banner strip to target`,
        sourceVal: 'Included',
        targetVal: 'None',
        defaultChecked: true,
        apply: (els) => {
          if (!els.some(isFooterEl)) els.push(JSON.parse(JSON.stringify(srcFooter)));
        }
      });
    }

    // 8. General Added Elements (Strictly skipping table and built-in components)
    sourceEls.forEach(srcEl => {
      if (isTableEl(srcEl) || isStampEl(srcEl) || isSigImgEl(srcEl) || isSigTxtEl(srcEl) || isBankText(srcEl) || isTermsText(srcEl) || isWatermarkEl(srcEl) || isFooterEl(srcEl)) {
        return;
      }
      const match = targetEls.find(tgtEl => {
        if (tgtEl.type !== srcEl.type) return false;
        if (srcEl.type === 'text') {
          return (tgtEl.text || '').trim() === (srcEl.text || '').trim();
        }
        if (srcEl.type === 'img') {
          return tgtEl.src === srcEl.src;
        }
        if (srcEl.type === 'rect') {
          return Math.abs((tgtEl.x || 0) - (srcEl.x || 0)) < 30 && Math.abs((tgtEl.y || 0) - (srcEl.y || 0)) < 30;
        }
        return false;
      });

      if (!match) {
        const label = srcEl.type === 'text' ? `Text: "${(srcEl.text || '').slice(0, 28)}..."` : (srcEl.type === 'img' ? 'Image Component' : 'Custom Shape');
        diffs.push({
          id: `diff_${diffIdCounter++}`,
          category: 'component',
          categoryLabel: 'Component',
          title: `Add ${label}`,
          desc: `Present in "${sourceName}" but not in "${targetName}"`,
          sourceVal: srcEl.type === 'text' ? (srcEl.text || '').slice(0, 32) : 'Included',
          targetVal: 'None',
          defaultChecked: true,
          apply: (els) => {
            els.push(JSON.parse(JSON.stringify(srcEl)));
          }
        });
      }
    });

    return diffs;
  }

  function openCompareAndSyncModal(initialSelectedKeys = []) {
    const existing = $('compare-sync-modal-overlay');
    if (existing) existing.remove();

    const seenNames = new Set();
    const allTemplates = [];
    allTemplates.push('Official Authentic A4 Print');
    seenNames.add('official authentic a4 print');
    seenNames.add('official a4 print');
    seenNames.add('sample');

    Object.keys(TPL).forEach(k => {
      const lower = k.toLowerCase();
      if (!seenNames.has(lower) && !seenNames.has(k) && !(store?.isTemplateDeleted && store.isTemplateDeleted(k))) {
        seenNames.add(lower);
        seenNames.add(k);
        allTemplates.push(k);
      }
    });
    if (typeof customTemplates === 'object' && customTemplates) {
      Object.keys(customTemplates).forEach(k => {
        const lower = k.toLowerCase();
        if (!seenNames.has(lower) && !seenNames.has(k) && !(store?.isTemplateDeleted && store.isTemplateDeleted(k))) {
          seenNames.add(lower);
          seenNames.add(k);
          allTemplates.push(k);
        }
      });
    }

    if (allTemplates.length < 2) {
      toast('Please have at least 2 templates created to compare and merge.');
      return;
    }

    const selArray = Array.from(initialSelectedKeys || []).filter(k => allTemplates.includes(k));
    let sourceName = selArray[0] || (currentTplName && allTemplates.includes(currentTplName) ? currentTplName : allTemplates[0]);
    let targetName = selArray[1] || allTemplates.find(k => k !== sourceName) || allTemplates[1];

    let currentDiffs = [];
    const checkedDiffIds = new Set();
    let currentCategoryFilter = 'all';

    let isLightTheme = localStorage.getItem('inv-compare-theme') === 'light';

    const overlay = document.createElement('div');
    overlay.id = 'compare-sync-modal-overlay';

    overlay.innerHTML = `
      <div class="compare-sync-dialog ${isLightTheme ? 'is-light-theme' : ''}" onclick="event.stopPropagation();">
        <!-- Minimalist Header -->
        <div style="background:var(--cs-surface);padding:14px 18px;border-bottom:1px solid var(--cs-border);display:flex;align-items:center;justify-content:space-between;gap:12px;">
          <div>
            <div style="font-size:14px;font-weight:700;color:var(--cs-text);letter-spacing:-0.2px;">Compare & Sync</div>
            <div style="font-size:11px;color:var(--cs-text-secondary);margin-top:1px;">Select differences to merge from source into target template.</div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;">
            <button id="compare-theme-toggle-btn" style="padding:4px 8px;font-size:11px;font-weight:600;background:var(--cs-chip-bg);color:var(--cs-text-secondary);border:1px solid var(--cs-chip-border);border-radius:5px;cursor:pointer;display:inline-flex;align-items:center;gap:4px;transition:0.15s;" title="Toggle White Background (Light Mode)">
              ${isLightTheme ? 'Dark' : 'White BG'}
            </button>
            <button id="compare-modal-close-btn" style="background:transparent;border:none;color:var(--cs-text-muted);border-radius:5px;padding:4px 7px;font-size:13px;cursor:pointer;line-height:1;transition:0.15s;" title="Close">
              
            </button>
          </div>
        </div>

        <!-- Minimalist Selector Row -->
        <div style="background:var(--cs-bg);padding:10px 18px;border-bottom:1px solid var(--cs-border);display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <div style="flex:1;min-width:180px;">
            <div style="font-size:10px;font-weight:600;color:var(--cs-text-muted);margin-bottom:3px;text-transform:uppercase;letter-spacing:0.4px;">Source (Copy from)</div>
            <select id="compare-source-select" style="width:100%;background:var(--cs-surface);color:var(--cs-text);border:1px solid var(--cs-border);border-radius:6px;padding:6px 9px;font-size:11.5px;outline:none;cursor:pointer;">
              ${allTemplates.map(t => `<option value="${t.replace(/"/g, '&quot;')}" ${t === sourceName ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </div>

          <button id="compare-swap-btn" style="background:var(--cs-chip-bg);border:1px solid var(--cs-chip-border);color:var(--cs-text-secondary);border-radius:6px;padding:6px 9px;font-size:11px;font-weight:600;cursor:pointer;margin-top:14px;display:inline-flex;align-items:center;gap:3px;transition:0.15s;" title="Swap direction">
            ⇄ Swap
          </button>

          <div style="flex:1;min-width:180px;">
            <div style="font-size:10px;font-weight:600;color:var(--cs-text-muted);margin-bottom:3px;text-transform:uppercase;letter-spacing:0.4px;">Target (Apply to)</div>
            <select id="compare-target-select" style="width:100%;background:var(--cs-surface);color:var(--cs-text);border:1px solid var(--cs-border);border-radius:6px;padding:6px 9px;font-size:11.5px;outline:none;cursor:pointer;">
              ${allTemplates.map(t => `<option value="${t.replace(/"/g, '&quot;')}" ${t === targetName ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </div>
        </div>

        <!-- Filter & Toolbar -->
        <div style="background:var(--cs-surface);padding:8px 18px;border-bottom:1px solid var(--cs-border);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <div id="compare-category-tabs" style="display:inline-flex;background:var(--cs-chip-bg);padding:2px;border-radius:6px;border:1px solid var(--cs-chip-border);gap:2px;">
            <button class="compare-cat-btn is-active" data-cat="all" style="padding:3px 8px;font-size:10.5px;font-weight:600;border:none;border-radius:4px;cursor:pointer;background:var(--cs-accent);color:var(--cs-accent-text);">
              All (<span id="cat-count-all">0</span>)
            </button>
            <button class="compare-cat-btn" data-cat="style" style="padding:3px 8px;font-size:10.5px;font-weight:600;border:none;border-radius:4px;cursor:pointer;background:transparent;color:var(--cs-text-muted);">
              Styles (<span id="cat-count-style">0</span>)
            </button>
            <button class="compare-cat-btn" data-cat="content" style="padding:3px 8px;font-size:10.5px;font-weight:600;border:none;border-radius:4px;cursor:pointer;background:transparent;color:var(--cs-text-muted);">
              Content (<span id="cat-count-content">0</span>)
            </button>
            <button class="compare-cat-btn" data-cat="component" style="padding:3px 8px;font-size:10.5px;font-weight:600;border:none;border-radius:4px;cursor:pointer;background:transparent;color:var(--cs-text-muted);">
              Components (<span id="cat-count-component">0</span>)
            </button>
          </div>

          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
            <button id="btn-select-all-styles" style="padding:3px 7px;font-size:10.5px;font-weight:500;background:var(--cs-chip-bg);color:var(--cs-text-secondary);border:1px solid var(--cs-chip-border);border-radius:4px;cursor:pointer;">
              Styles Only
            </button>
            <button id="btn-deselect-seal-sig" style="padding:3px 7px;font-size:10.5px;font-weight:500;background:var(--cs-chip-bg);color:var(--cs-text-secondary);border:1px solid var(--cs-chip-border);border-radius:4px;cursor:pointer;" title="Exclude Seal & Signature">
              Exclude Seal/Sig
            </button>
            <button id="btn-toggle-select-all" style="padding:3px 7px;font-size:10.5px;font-weight:500;background:var(--cs-chip-bg);color:var(--cs-text-secondary);border:1px solid var(--cs-chip-border);border-radius:4px;cursor:pointer;">
              Check All
            </button>
          </div>
        </div>

        <!-- Diff Items List -->
        <div id="compare-diff-list" style="flex:1;overflow-y:auto;padding:12px 18px;max-height:54vh;"></div>

        <!-- Minimalist Footer -->
        <div style="background:var(--cs-surface);padding:10px 18px;border-top:1px solid var(--cs-border);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <div id="compare-status-text" style="font-size:11.5px;color:var(--cs-text-secondary);font-weight:500;">
            0 changes selected
          </div>

          <div style="display:flex;align-items:center;gap:6px;">
            <button id="compare-cancel-btn" style="padding:6px 12px;font-size:11.5px;font-weight:600;background:var(--cs-btn-secondary-bg);color:var(--cs-btn-secondary-text);border:1px solid var(--cs-btn-secondary-border);border-radius:6px;cursor:pointer;">
              Cancel
            </button>
            <button id="compare-apply-btn" style="padding:6px 14px;font-size:11.5px;font-weight:600;background:var(--cs-accent);color:var(--cs-accent-text);border:none;border-radius:6px;cursor:pointer;display:inline-flex;align-items:center;gap:4px;transition:0.15s;">
              Apply Changes
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const dialogEl = overlay.querySelector('.compare-sync-dialog');
    const sourceSelect = overlay.querySelector('#compare-source-select');
    const targetSelect = overlay.querySelector('#compare-target-select');
    const swapBtn = overlay.querySelector('#compare-swap-btn');
    const themeToggleBtn = overlay.querySelector('#compare-theme-toggle-btn');
    const closeBtn = overlay.querySelector('#compare-modal-close-btn');
    const cancelBtn = overlay.querySelector('#compare-cancel-btn');
    const applyBtn = overlay.querySelector('#compare-apply-btn');
    const diffListEl = overlay.querySelector('#compare-diff-list');
    const statusTextEl = overlay.querySelector('#compare-status-text');

    if (themeToggleBtn) {
      themeToggleBtn.onclick = () => {
        isLightTheme = !isLightTheme;
        localStorage.setItem('inv-compare-theme', isLightTheme ? 'light' : 'dark');
        dialogEl.classList.toggle('is-light-theme', isLightTheme);
        themeToggleBtn.innerHTML = isLightTheme ? 'Dark' : 'White BG';
      };
    }

    function refreshDiff() {
      sourceName = sourceSelect.value;
      targetName = targetSelect.value;

      if (sourceName === targetName) {
        diffListEl.innerHTML = `
          <div style="text-align:center;padding:36px 16px;color:var(--cs-text-muted);background:var(--cs-surface);border:1px dashed var(--cs-border);border-radius:8px;">
            <div style="font-size:13px;font-weight:600;color:var(--cs-text);">Source and target are the same template</div>
            <div style="font-size:11px;color:var(--cs-text-muted);margin-top:2px;">Select two different templates to compare differences.</div>
          </div>
        `;
        checkedDiffIds.clear();
        updateFooterStatus();
        return;
      }

      const srcEls = getTplElements(sourceName, true);
      const tgtEls = getTplElements(targetName, true);

      currentDiffs = computeTemplateDiff(srcEls, tgtEls, sourceName, targetName);
      checkedDiffIds.clear();
      currentDiffs.forEach(d => {
        if (d.defaultChecked) checkedDiffIds.add(d.id);
      });

      overlay.querySelector('#cat-count-all').textContent = currentDiffs.length;
      overlay.querySelector('#cat-count-style').textContent = currentDiffs.filter(d => d.category === 'style' || d.category === 'layout').length;
      overlay.querySelector('#cat-count-content').textContent = currentDiffs.filter(d => d.category === 'content').length;
      overlay.querySelector('#cat-count-component').textContent = currentDiffs.filter(d => d.category === 'component').length;

      renderDiffList();
    }

    function renderDiffList() {
      const filtered = currentCategoryFilter === 'all' 
        ? currentDiffs 
        : currentDiffs.filter(d => d.category === currentCategoryFilter || (currentCategoryFilter === 'style' && d.category === 'layout'));

      if (currentDiffs.length === 0) {
        diffListEl.innerHTML = `
          <div style="text-align:center;padding:36px 16px;color:var(--cs-text-muted);background:var(--cs-surface);border:1px dashed var(--cs-border);border-radius:8px;">
            <div style="font-size:13px;font-weight:600;color:var(--cs-text);">Templates are already in sync</div>
            <div style="font-size:11px;color:var(--cs-text-muted);margin-top:2px;">No style, layout, or content differences found.</div>
          </div>
        `;
        updateFooterStatus();
        return;
      }

      if (filtered.length === 0) {
        diffListEl.innerHTML = `
          <div style="text-align:center;padding:30px 16px;color:var(--cs-text-muted);background:var(--cs-surface);border:1px dashed var(--cs-border);border-radius:8px;">
            <div style="font-size:12px;font-weight:600;color:var(--cs-text);">No differences in this category</div>
            <div style="font-size:11px;color:var(--cs-text-muted);margin-top:2px;">Switch back to "All" to view all available items.</div>
          </div>
        `;
        updateFooterStatus();
        return;
      }

      diffListEl.innerHTML = filtered.map(d => {
        const isChecked = checkedDiffIds.has(d.id);

        return `
          <div class="diff-item-card ${isChecked ? 'is-checked' : ''}" data-id="${d.id}">
            <input type="checkbox" class="diff-item-checkbox" data-id="${d.id}" ${isChecked ? 'checked' : ''}>
            <div style="flex:1;min-width:0;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span class="diff-tag ${d.isSealOrSig ? 'diff-tag-variant' : ''}">
                  ${d.categoryLabel || d.category}
                </span>
                <span style="font-size:12px;font-weight:600;color:var(--cs-text);">
                  ${d.title}
                </span>
                ${d.isSealOrSig ? `
                  <span class="diff-tag diff-tag-variant">
                    Variant
                  </span>
                ` : ''}
              </div>

              <div style="font-size:11px;color:var(--cs-text-secondary);margin-top:2px;line-height:1.3;">
                ${d.desc}
              </div>

              <div class="diff-chip-row">
                <span class="diff-chip diff-chip-target">
                  Current: ${d.isColor ? `<span style="display:inline-block;width:10px;height:10px;background:${d.targetVal};border:1px solid var(--cs-border);border-radius:2px;vertical-align:middle;margin:0 3px;"></span>${d.targetVal}` : d.targetVal}
                </span>
                <span class="diff-arrow">→</span>
                <span class="diff-chip diff-chip-source">
                  New: ${d.isColor ? `<span style="display:inline-block;width:10px;height:10px;background:${d.sourceVal};border:1px solid var(--cs-border);border-radius:2px;vertical-align:middle;margin:0 3px;"></span>${d.sourceVal}` : d.sourceVal}
                </span>
              </div>
            </div>
          </div>
        `;
      }).join('');

      diffListEl.querySelectorAll('.diff-item-card').forEach(card => {
        card.onclick = (e) => {
          if (e.target.tagName === 'INPUT') return;
          const id = card.dataset.id;
          const cb = card.querySelector('.diff-item-checkbox');
          if (checkedDiffIds.has(id)) {
            checkedDiffIds.delete(id);
            if (cb) cb.checked = false;
            card.classList.remove('is-checked');
          } else {
            checkedDiffIds.add(id);
            if (cb) cb.checked = true;
            card.classList.add('is-checked');
          }
          updateFooterStatus();
        };
      });

      diffListEl.querySelectorAll('.diff-item-checkbox').forEach(cb => {
        cb.onchange = () => {
          const id = cb.dataset.id;
          const card = cb.closest('.diff-item-card');
          if (cb.checked) {
            checkedDiffIds.add(id);
            if (card) card.classList.add('is-checked');
          } else {
            checkedDiffIds.delete(id);
            if (card) card.classList.remove('is-checked');
          }
          updateFooterStatus();
        };
      });

      updateFooterStatus();
    }

    function updateFooterStatus() {
      statusTextEl.innerHTML = `
        <span style="color:var(--cs-text);font-weight:600;">${checkedDiffIds.size}</span> of ${currentDiffs.length} change(s) selected
      `;
      applyBtn.disabled = checkedDiffIds.size === 0;
      applyBtn.style.opacity = checkedDiffIds.size === 0 ? '0.4' : '1';
      applyBtn.style.cursor = checkedDiffIds.size === 0 ? 'not-allowed' : 'pointer';
    }

    sourceSelect.onchange = refreshDiff;
    targetSelect.onchange = refreshDiff;

    swapBtn.onclick = () => {
      const s = sourceSelect.value;
      const t = targetSelect.value;
      sourceSelect.value = t;
      targetSelect.value = s;
      refreshDiff();
    };

    overlay.querySelectorAll('.compare-cat-btn').forEach(btn => {
      btn.onclick = () => {
        overlay.querySelectorAll('.compare-cat-btn').forEach(b => {
          b.classList.remove('is-active');
          b.style.background = 'transparent';
          b.style.color = 'var(--cs-text-muted)';
        });
        btn.classList.add('is-active');
        btn.style.background = 'var(--cs-accent)';
        btn.style.color = 'var(--cs-accent-text)';
        currentCategoryFilter = btn.dataset.cat;
        renderDiffList();
      };
    });

    overlay.querySelector('#btn-select-all-styles').onclick = () => {
      currentDiffs.forEach(d => {
        if (d.category === 'style' || d.category === 'layout' || d.category === 'content') {
          checkedDiffIds.add(d.id);
        }
      });
      renderDiffList();
    };

    overlay.querySelector('#btn-deselect-seal-sig').onclick = () => {
      currentDiffs.forEach(d => {
        if (d.isSealOrSig) {
          checkedDiffIds.delete(d.id);
        }
      });
      renderDiffList();
    };

    overlay.querySelector('#btn-toggle-select-all').onclick = () => {
      if (checkedDiffIds.size === currentDiffs.length) {
        checkedDiffIds.clear();
      } else {
        currentDiffs.forEach(d => checkedDiffIds.add(d.id));
      }
      renderDiffList();
    };

    const cleanup = () => {
      overlay.remove();
    };

    closeBtn.onclick = cleanup;
    cancelBtn.onclick = cleanup;
    overlay.onclick = (e) => {
      if (e.target === overlay) cleanup();
    };

    applyBtn.onclick = () => {
      if (checkedDiffIds.size === 0) return;

      const toApply = currentDiffs.filter(d => checkedDiffIds.has(d.id));
      const targetEls = JSON.parse(JSON.stringify(getTplElements(targetName, true)));

      toApply.forEach(d => {
        if (typeof d.apply === 'function') {
          try {
            d.apply(targetEls);
          } catch (err) {
            console.error('Error applying diff:', d, err);
          }
        }
      });

      let maxUid = Math.max(1000, ...targetEls.map(e => +e.id || 0)) + 1;
      targetEls.forEach(e => {
        if (!e.id) e.id = maxUid++;
      });

      const now = Date.now();
      lastLocalEditT = now;

      if (typeof customTemplates === 'object' && customTemplates) {
        customTemplates[targetName] = JSON.parse(JSON.stringify(targetEls));
        const cleanName = targetName.replace(/[.#$\[\]\/]/g, '_');
        if (cleanName !== targetName) {
          customTemplates[cleanName] = JSON.parse(JSON.stringify(targetEls));
        }
      }
      if (store?.settings) {
        if (!store.settings.betaInvoiceTemplates) store.settings.betaInvoiceTemplates = {};
        store.settings.betaInvoiceTemplates[targetName] = JSON.parse(JSON.stringify(targetEls));
        const cleanName = targetName.replace(/[.#$\[\]\/]/g, '_');
        if (cleanName !== targetName) {
          store.settings.betaInvoiceTemplates[cleanName] = JSON.parse(JSON.stringify(targetEls));
        }
        if (currentTplName === targetName) {
          store.settings.activeBetaDesign = JSON.parse(JSON.stringify(targetEls));
          store.settings.activeBetaTemplate = targetName;
          store.settings.activeBetaDesignUpdatedAt = now;
        }
      }

      try {
        localStorage.setItem('inv-custom-templates', JSON.stringify(customTemplates));
        if (currentTplName === targetName) {
          localStorage.setItem('inv-design', JSON.stringify(targetEls));
          localStorage.setItem('inv-design-tpl', targetName);
          localStorage.setItem('inv-design-time', String(now));
        }
      } catch (_) {}

      if (typeof store?.markTemplateSaved === 'function') {
        store.markTemplateSaved(targetName);
      }
      saveCustomTemplates();

      if (currentTplName === targetName) {
        loadT(targetName);
      }

      renderTplPanel();
      cleanup();
      toast(`Merged ${toApply.length} change(s) into "${targetName}" successfully!`);
    };

    refreshDiff();
  }

  // ==========================================================================
  // OFFICIAL A4 HTML PREVIEW & DIRECT PRINT MODAL
  // ==========================================================================

  async function openOfficialHtmlPreviewModal() {
    const existing = $('beta-html-preview-overlay');
    if (existing) existing.remove();

    if (typeof snap === 'function') snap();
    let htmlContent = '';
    try {
      const { renderBetaInvoiceHtml } = await import('./InvoiceModal.js');
      const sampleOrder = {
        invoiceNumber: 'IN-TS-2026-00041',
        quotationNumber: 'QT-TS-2026-00041',
        orderNumber: 'ORD-2026-00041',
        date: '20/10/2026',
        customerName: 'Mr. Oshada Vishwanath',
        customerPhone: '0711116828',
        customerAddress: 'Hittetiya, Matara',
        items: [
          { name: 'CAT 6 Cables [M] 1M (305m Drum)', unitPrice: 240, qty: 1, warranty: '1 Year' },
          { name: 'CAT 6 Cables [G] 1M (Patch Cord)', unitPrice: 790, qty: 1, warranty: '1 Year' },
          { name: 'Network Point Cat6 Structured Cabling', unitPrice: 5500, qty: 1, warranty: '2 Years' },
          { name: '0.65 KVA UPS Power Backup Unit', unitPrice: 12800, qty: 1, warranty: '2 Years' },
          { name: 'Vehicle GPS System [HIGHEND] (06M Online)', unitPrice: 10990, qty: 1, warranty: '6 Months' }
        ],
        subtotal: 184630,
        total: 184630,
        paidAmount: 0,
        balance: 184630,
        discountAmount: 0,
        serviceCharges: 0
      };
      htmlContent = renderBetaInvoiceHtml(sampleOrder, store, null, { canvasElements: els, isCustomizerPreview: true, templateId: currentTplName });
    } catch (_) {
      htmlContent = generateOfficialA4Html(store);
    }
    const modal = document.createElement('div');
    modal.id = 'beta-html-preview-overlay';
    modal.style.cssText = `
      position: fixed;
      inset: 0;
      background: rgba(10, 15, 30, 0.85);
      backdrop-filter: blur(8px);
      z-index: 100050;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 16px;
    `;

    modal.innerHTML = `
      <div style="width: 95vw; max-width: 960px; height: 94vh; background: #ffffff; border-radius: 12px; box-shadow: 0 25px 60px rgba(0,0,0,0.5); display: flex; flex-direction: column; overflow: hidden; border: 1px solid rgba(255,255,255,0.2);">
        <div style="background: #111827; color: #ffffff; padding: 10px 16px; display: flex; align-items: center; justify-content: space-between; flex-shrink: 0;">
          <div style="display: flex; align-items: center; gap: 8px;">
            <span style="font-size: 16px;"></span>
            <span style="font-size: 13px; font-weight: 800;">Authentic A4 Print Template (Live Database Connected)</span>
            <span style="font-size: 10px; font-weight: 800; background: #c8161d; color: #fff; padding: 2px 6px; border-radius: 999px;">A4 PRINT READY</span>
          </div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <button id="modal-copy-html-btn" style="background: rgba(255,255,255,0.12); color: #fff; border: 1px solid rgba(255,255,255,0.25); padding: 5px 12px; border-radius: 6px; font-size: 11px; font-weight: 700; cursor: pointer;">Copy HTML</button>
            <button id="modal-direct-print-btn" style="background: #c8161d; color: #fff; border: none; padding: 5px 14px; border-radius: 6px; font-size: 11px; font-weight: 800; cursor: pointer; display: flex; align-items: center; gap: 5px;">Print / Save PDF</button>
            <button id="modal-close-html-btn" style="background: none; border: none; color: #9ca3af; font-size: 18px; cursor: pointer; padding: 0 4px; line-height: 1;">Close</button>
          </div>
        </div>
        <div style="flex: 1; background: #e5e7eb; position: relative;">
          <iframe id="official-html-preview-frame" style="width: 100%; height: 100%; border: none;"></iframe>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    const frame = modal.querySelector('#official-html-preview-frame');
    if (frame) {
      frame.onload = () => {
        try {
          const doc = frame.contentWindow.document;
          const toolbar = doc.querySelector('.toolbar');
          if (toolbar) toolbar.style.display = 'none';
        } catch (_) {}
      };
      frame.srcdoc = htmlContent;
    }

    const printBtn = modal.querySelector('#modal-direct-print-btn');
    if (printBtn) {
      printBtn.onclick = () => {
        try {
          if (frame && frame.contentWindow) {
            frame.contentWindow.focus();
            frame.contentWindow.print();
          }
        } catch (_) {
          window.print();
        }
      };
    }

    const copyBtn = modal.querySelector('#modal-copy-html-btn');
    if (copyBtn) {
      copyBtn.onclick = () => {
        navigator.clipboard.writeText(htmlContent).then(() => {
          copyBtn.textContent = 'Done Copied!';
          setTimeout(() => { copyBtn.textContent = 'Copy HTML'; }, 2000);
          toast('Official HTML template copied to clipboard');
        });
      };
    }

    const closeBtn = modal.querySelector('#modal-close-html-btn');
    if (closeBtn) closeBtn.onclick = () => modal.remove();
    modal.onclick = (e) => {
      if (e.target === modal) modal.remove();
    };
  }

  // Hook up top bar buttons for Official Template & HTML preview
  const previewHtmlBtn = $('btn-preview-official-html');
  if (previewHtmlBtn) previewHtmlBtn.onclick = openOfficialHtmlPreviewModal;

  const loadOfficialBtn = $('btn-load-official-tpl');
  if (loadOfficialBtn) {
    loadOfficialBtn.onclick = () => {
      loadT('Nintavur Chess Union Bill');
      toast('Loaded Nintavur Chess Union Bill template!');
    };
  }
  function showConfirmModal({ title, message, confirmText = 'Confirm', danger = false }) {
    return new Promise((resolve) => {
      const overlay = $('customizer-modal-overlay');
      const titleEl = $('customizer-modal-title');
      const bodyEl = $('customizer-modal-body');
      const confirmBtn = $('customizer-modal-confirm-btn');
      const cancelBtn = $('customizer-modal-cancel-btn');
      const closeBtn = $('customizer-modal-close-btn');

      if (!overlay || !titleEl || !bodyEl || !confirmBtn) return resolve(false);

      titleEl.textContent = title;
      bodyEl.innerHTML = `<p style="margin:0;">${message}</p>`;
      confirmBtn.textContent = confirmText;
      confirmBtn.className = 'customizer-modal-btn ' + (danger ? 'btn-danger' : 'btn-confirm');

      overlay.classList.remove('hide');

      const onConfirm = (ev) => {
        if (ev) ev.stopPropagation();
        cleanup();
        resolve(true);
      };
      const onCancel = (ev) => {
        if (ev) ev.stopPropagation();
        cleanup();
        resolve(false);
      };

      const onKey = (ev) => {
        if (ev.key === 'Enter') onConfirm(ev);
        if (ev.key === 'Escape') onCancel(ev);
      };

      const onOverlayClick = (ev) => {
        if (ev.target === overlay) onCancel(ev);
      };

      const cleanup = () => {
        overlay.classList.add('hide');
        confirmBtn.removeEventListener('click', onConfirm);
        if (cancelBtn) cancelBtn.removeEventListener('click', onCancel);
        if (closeBtn) closeBtn.removeEventListener('click', onCancel);
        overlay.removeEventListener('click', onOverlayClick);
        window.removeEventListener('keydown', onKey);
      };

      confirmBtn.addEventListener('click', onConfirm);
      if (cancelBtn) cancelBtn.addEventListener('click', onCancel);
      if (closeBtn) closeBtn.addEventListener('click', onCancel);
      overlay.addEventListener('click', onOverlayClick);
      window.addEventListener('keydown', onKey);
      confirmBtn.focus();
    });
  }

  function showPromptModal({ title, message, defaultValue = '', placeholder = '' }) {
    return new Promise((resolve) => {
      const overlay = $('customizer-modal-overlay');
      const titleEl = $('customizer-modal-title');
      const bodyEl = $('customizer-modal-body');
      const confirmBtn = $('customizer-modal-confirm-btn');
      const cancelBtn = $('customizer-modal-cancel-btn');
      const closeBtn = $('customizer-modal-close-btn');

      if (!overlay || !titleEl || !bodyEl || !confirmBtn) return resolve(null);

      titleEl.textContent = title;
      bodyEl.innerHTML = `
        <p style="margin:0 0 10px;">${message}</p>
        <input type="text" id="customizer-modal-input-field" class="customizer-modal-input" placeholder="${placeholder}" value="${defaultValue}">
      `;
      confirmBtn.textContent = 'Save';
      confirmBtn.className = 'customizer-modal-btn btn-confirm';

      overlay.classList.remove('hide');

      const input = $('customizer-modal-input-field');

      const onConfirm = (ev) => {
        if (ev) ev.stopPropagation();
        const val = input ? input.value : '';
        cleanup();
        resolve(val);
      };
      const onCancel = (ev) => {
        if (ev) ev.stopPropagation();
        cleanup();
        resolve(null);
      };

      const onOverlayClick = (ev) => {
        if (ev.target === overlay) onCancel(ev);
      };

      const cleanup = () => {
        overlay.classList.add('hide');
        confirmBtn.removeEventListener('click', onConfirm);
        if (cancelBtn) cancelBtn.removeEventListener('click', onCancel);
        if (closeBtn) closeBtn.removeEventListener('click', onCancel);
        overlay.removeEventListener('click', onOverlayClick);
      };

      confirmBtn.addEventListener('click', onConfirm);
      if (cancelBtn) cancelBtn.addEventListener('click', onCancel);
      if (closeBtn) closeBtn.addEventListener('click', onCancel);
      overlay.addEventListener('click', onOverlayClick);

      if (input) {
        setTimeout(() => {
          input.focus();
          input.select();
        }, 30);
        input.onkeydown = (e) => {
          e.stopPropagation();
          if (e.key === 'Enter') onConfirm(e);
          if (e.key === 'Escape') onCancel(e);
        };
      }
    });
  }

  function getDeletedTemplates() {
    if (!store?.recycleBin || !Array.isArray(store.recycleBin)) return [];
    return store.recycleBin.filter(i => i.type === 'beta_invoice_template' || i.type === 'template');
  }

  function isOfficialMainTemplate(k) {
    if (!k) return false;
    const lower = String(k).toLowerCase().trim();
    if (lower.includes('copy')) return false;
    return (
      k.includes('') ||
      k.includes('') ||
      lower.includes('no seal') ||
      k === 'Official Authentic A4 Print' ||
      k === 'Official A4 Print' ||
      k === 'Official A4 Print (Authentic)' ||
      k === 'TECH TRIBE OFFICIAL (Final)' ||
      k === 'TECH TRIBE OFFICIAL' ||
      k === 'sample' ||
      k === 'Sample' ||
      k === 'Final Template 20/10/2026' ||
      k === (store?.settings?.officialTemplateDisplayName || '') ||
      k === 'TECH TRIBE (Quotation)' ||
      lower.includes('quotation')
    );
  }

  async function deleteTpl(k) {
    const confirmed = await showConfirmModal({
      title: 'Move Template to Recycle Bin',
      message: `Move template "<strong>${k}</strong>" to Recycle Bin? You can recover it anytime from the Bin tab.`,
      confirmText: 'Move to Bin',
      danger: true
    });
    if (!confirmed) return;

    const templateData = getTplElements(k);

    // Mark deleted in store tombstones (and any aliases)
    if (store?.markTemplateDeleted) {
      store.markTemplateDeleted(k);
      store.markTemplateDeleted(k.replace(/[.#$\[\]\/]/g, '_'));
      const slug = String(k).toLowerCase().replace(/[^a-z0-9]+/g, '-');
      store.markTemplateDeleted(slug);
      const lower = String(k).toLowerCase();
      if (lower === 'sample' || lower === 'final template 20/10/2026' || lower === 'final template 20_10_2026') {
        store.markTemplateDeleted('sample');
        store.markTemplateDeleted('Sample');
        store.markTemplateDeleted('Final Template 20/10/2026');
        store.markTemplateDeleted('Final Template 20_10_2026');
      }
    }

    // 1. Move to store.recycleBin
    if (store) {
      if (!Array.isArray(store.recycleBin)) store.recycleBin = [];
      store.recycleBin.unshift({
        id: 'bin-tpl-' + Date.now(),
        type: 'beta_invoice_template',
        title: k,
        meta: `Beta Invoice Template • ${(templateData || []).length} elements`,
        data: { name: k, elements: templateData },
        deletedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        deletedBy: 'Admin',
        reason: 'Deleted from Beta Customizer'
      });
      if (typeof store.syncBetaTemplatesToCustomTemplates === 'function') {
        store.syncBetaTemplatesToCustomTemplates(false);
      }
      if (typeof store.persist === 'function') {
        store.persist(false, `Move template "${k}" to Recycle Bin`, true);
      }
    }

    // 2. Remove from active TPL & customTemplates
    delete TPL[k];
    delete customTemplates[k];
    if (store?.settings?.betaInvoiceTemplates) {
      delete store.settings.betaInvoiceTemplates[k];
      delete store.settings.betaInvoiceTemplates[k.replace(/[.#$\[\]\/]/g, '_')];
    }
    try {
      const localCustom = JSON.parse(localStorage.getItem('inv-custom-templates') || '{}');
      delete localCustom[k];
      delete localCustom[k.replace(/[.#$\[\]\/]/g, '_')];
      localStorage.setItem('inv-custom-templates', JSON.stringify(localCustom));
    } catch (_) {}
    if (Array.isArray(store?.settings?.customTemplates)) {
      store.settings.customTemplates = store.settings.customTemplates.filter(t => {
        if (!t) return false;
        const n = t.name || t.title || t.id;
        return n !== k && n !== k.replace(/[.#$\[\]\/]/g, '_') && (store?.isTemplateDeleted ? !store.isTemplateDeleted(n) : true);
      });
    }
    const lower = String(k).toLowerCase();
    if (lower === 'sample' || lower === 'final template 20/10/2026' || lower === 'final template 20_10_2026') {
      delete TPL['sample'];
      delete TPL['Sample'];
      delete TPL['Final Template 20/10/2026'];
      delete customTemplates['sample'];
      delete customTemplates['Sample'];
      delete customTemplates['Final Template 20/10/2026'];
      delete customTemplates['Final Template 20_10_2026'];
      if (store?.settings?.betaInvoiceTemplates) {
        delete store.settings.betaInvoiceTemplates['sample'];
        delete store.settings.betaInvoiceTemplates['Sample'];
        delete store.settings.betaInvoiceTemplates['Final Template 20/10/2026'];
        delete store.settings.betaInvoiceTemplates['Final Template 20_10_2026'];
      }
    }

    saveCustomTemplates();
    if (currentTplName === k || (lower === 'sample' && String(currentTplName).toLowerCase() === 'sample')) {
      const nextKey = Object.keys(TPL)[0];
      if (nextKey) loadT(nextKey);
    }
    renderTplPanel();
    toast(`Template "${k}" moved to Recycle Bin`);
  }

  function recoverDeletedTemplate(binId) {
    if (!store) return;
    const entry = (store.recycleBin || []).find(b => b.id === binId);
    if (!entry) return;
    const tplName = entry.data?.name || entry.title || 'Restored Template';
    const tplElements = entry.data?.elements || entry.data || [];

    // Put back into customTemplates & TPL
    customTemplates[tplName] = tplElements;
    TPL[tplName] = () => JSON.parse(JSON.stringify(tplElements));
    currentTplName = tplName;
    if (store?.markTemplateSaved) store.markTemplateSaved(tplName);
    saveCustomTemplates();

    // Remove from store.recycleBin & persist
    if (typeof store.recoverItem === 'function') {
      store.recoverItem(binId);
    } else {
      store.recycleBin = (store.recycleBin || []).filter(b => b.id !== binId);
      if (typeof store.persist === 'function') {
        store.persist(false, `Recover template "${tplName}"`, true);
      }
    }

    renderTplPanel();
    toast(`Restored template: "${tplName}"`);
  }

  async function permanentlyDeleteTemplate(binId) {
    const confirmed = await showConfirmModal({
      title: 'Permanently Delete Template',
      message: 'This will permanently remove this template from the Recycle Bin and Firebase Cloud. Are you sure?',
      confirmText: 'Delete Forever',
      danger: true
    });
    if (!confirmed) return;
    if (store) {
      if (typeof store.permanentlyDeleteItem === 'function') {
        store.permanentlyDeleteItem(binId);
      } else {
        store.recycleBin = (store.recycleBin || []).filter(b => b.id !== binId);
        if (typeof store.persist === 'function') {
          store.persist(false, 'Permanently delete template', true);
        }
      }
    }
    renderTplPanel();
    toast('Permanently deleted from Recycle Bin');
  }

  function renameTpl(oldName, newName) {
    newName = (newName || '').trim();
    if (!newName || newName === oldName) {
      renderTplPanel();
      return;
    }
    const isOldOfficial = (
      oldName === 'Official Authentic A4 Print' ||
      oldName === 'Official A4 Print' ||
      oldName === 'Official A4 Print (Authentic)' ||
      oldName === 'sample' ||
      oldName === 'Sample' ||
      (store?.settings?.officialTemplateDisplayName && oldName === store.settings.officialTemplateDisplayName)
    );

    if (isOldOfficial) {
      if (store?.settings) {
        store.settings.officialTemplateDisplayName = newName;
      }
      const data = getTplElements(oldName);
      TPL[newName] = () => JSON.parse(JSON.stringify(data));
      customTemplates[newName] = data;
      if (store?.settings?.betaInvoiceTemplates) {
        store.settings.betaInvoiceTemplates[newName] = data;
      }
      currentTplName = newName;
      updateHeaderCurrentTemplate();
      saveCustomTemplates();
      renderTplPanel();
      toast(`Official template renamed to: ${newName}`);
      return;
    }

    if (TPL[newName]) {
      toast(`A template named "${newName}" already exists`);
      renderTplPanel();
      return;
    }
    const data = getTplElements(oldName);
    delete TPL[oldName];
    delete customTemplates[oldName];
    if (store?.markTemplateDeleted) store.markTemplateDeleted(oldName);
    if (store?.markTemplateSaved) store.markTemplateSaved(newName);
    customTemplates[newName] = data;
    TPL[newName] = () => JSON.parse(JSON.stringify(data));
    if (currentTplName === oldName) {
      currentTplName = newName;
      updateHeaderCurrentTemplate();
    }
    if (store?.settings) {
      if (store.settings.quotationTemplate === oldName) store.settings.quotationTemplate = newName;
      if (store.settings.defaultQuotationTemplate === oldName) store.settings.defaultQuotationTemplate = newName;
    }
    saveCustomTemplates();
    renderTplPanel();
    toast(`Renamed to: ${newName}`);
  }

  function startRenameTpl(oldName, spanEl) {
    if (!spanEl || !spanEl.parentNode) return;
    const isOldOfficial = (
      oldName === 'Official Authentic A4 Print' ||
      oldName === 'Official A4 Print' ||
      oldName === 'Official A4 Print (Authentic)' ||
      oldName === 'sample' ||
      oldName === 'Sample' ||
      (store?.settings?.officialTemplateDisplayName && oldName === store.settings.officialTemplateDisplayName)
    );
    const initialVal = isOldOfficial ? (store?.settings?.officialTemplateDisplayName || 'Official Authentic A4 Print') : oldName;
    const input = document.createElement('input');
    input.type = 'text';
    input.value = initialVal;
    input.style.cssText =
      'width: 100%; font-size: 11px; font-weight: 700; padding: 2px 4px; border: 1.5px solid var(--ac); border-radius: 4px; background: var(--ui); color: var(--tx); outline: none; box-sizing: border-box;';

    let committed = false;
    const commit = () => {
      if (committed) return;
      committed = true;
      renameTpl(oldName, input.value);
    };

    input.onclick = (e) => e.stopPropagation();
    input.onmousedown = (e) => e.stopPropagation();
    input.onkeydown = (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') {
        commit();
      } else if (e.key === 'Escape') {
        committed = true;
        renderTplPanel();
      }
    };
    input.onblur = commit;

    spanEl.replaceWith(input);
    setTimeout(() => {
      input.focus();
      input.select();
    }, 10);
  }

  function showCreateNewTemplateModal() {
    return new Promise((resolve) => {
      const overlay = $('customizer-modal-overlay');
      const titleEl = $('customizer-modal-title');
      const bodyEl = $('customizer-modal-body');
      const confirmBtn = $('customizer-modal-confirm-btn');
      const cancelBtn = $('customizer-modal-cancel-btn');
      const closeBtn = $('customizer-modal-close-btn');
      const cardEl = $('customizer-modal-card');

      if (!overlay || !titleEl || !bodyEl || !confirmBtn) return resolve(null);

      if (cardEl) {
        cardEl.style.width = '520px';
        cardEl.style.maxWidth = '92vw';
      }

      titleEl.innerHTML = `<span style="display:flex;align-items:center;gap:6px;">Create New Invoice Template</span>`;

      // Suggest default unique name based on existing count
      let baseCount = 1;
      let defaultName = `Tech Tribe Custom ${baseCount}`;
      while (TPL[defaultName] || (customTemplates && customTemplates[defaultName])) {
        baseCount++;
        defaultName = `Tech Tribe Custom ${baseCount}`;
      }

      bodyEl.innerHTML = `
        <div style="margin-bottom:14px;">
          <label style="display:block;font-size:11.5px;font-weight:700;color:var(--tx);margin-bottom:5px;">Template Name:</label>
          <input type="text" id="new-tpl-name-input" class="customizer-modal-input" placeholder="e.g. Modern Retail Bill, Dark Security Invoice, Wholesale Layout..." value="${defaultName}" style="font-size:13px;font-weight:600;width:100%;">
          <span style="font-size:10px;color:#9ca3af;margin-top:3px;display:block;">This template will be saved to Canva Studio and appear in the Print dropdown menu.</span>
        </div>

        <div style="margin-bottom:8px;">
          <label style="display:block;font-size:11.5px;font-weight:700;color:var(--tx);margin-bottom:6px;">Choose Starting Foundation:</label>
          <div style="display:grid;grid-template-columns:repeat(2, 1fr);gap:8px;" id="new-tpl-style-grid">
            <label class="new-tpl-choice is-selected" data-style="official" style="display:flex;align-items:flex-start;gap:8px;padding:9px 10px;border-radius:8px;border:1.5px solid #8b5cf6;background:rgba(255,255,255,0.08);cursor:pointer;transition:all 0.15s ease;">
              <input type="radio" name="new-tpl-foundation" value="official" checked style="margin-top:2px;">
              <div>
                <div style="font-size:11.5px;font-weight:700;color:var(--tx);">Official Authentic A4</div>
                <div style="font-size:10px;color:#9ca3af;line-height:1.3;">Standard Tech Tribe layout with logos, stamps, terms, and bank details.</div>
              </div>
            </label>

            <label class="new-tpl-choice" data-style="no_signature" style="display:flex;align-items:flex-start;gap:8px;padding:9px 10px;border-radius:8px;border:1px solid var(--bd);background:var(--bg);cursor:pointer;transition:all 0.15s ease;">
              <input type="radio" name="new-tpl-foundation" value="no_signature" style="margin-top:2px;">
              <div>
                <div style="font-size:11.5px;font-weight:700;color:var(--tx);">Clean (No Seal / Stamp)</div>
                <div style="font-size:10px;color:#9ca3af;line-height:1.3;">Official layout without seal or signature lines (ideal for estimates & drafts).</div>
              </div>
            </label>

            <label class="new-tpl-choice" data-style="modern_blue" style="display:flex;align-items:flex-start;gap:8px;padding:9px 10px;border-radius:8px;border:1px solid var(--bd);background:var(--bg);cursor:pointer;transition:all 0.15s ease;">
              <input type="radio" name="new-tpl-foundation" value="modern_blue" style="margin-top:2px;">
              <div>
                <div style="font-size:11.5px;font-weight:700;color:var(--tx);">Modern Blue Corporate</div>
                <div style="font-size:10px;color:#9ca3af;line-height:1.3;">Indigo and royal blue header with sleek item grid.</div>
              </div>
            </label>

            <label class="new-tpl-choice" data-style="dark_cctv" style="display:flex;align-items:flex-start;gap:8px;padding:9px 10px;border-radius:8px;border:1px solid var(--bd);background:var(--bg);cursor:pointer;transition:all 0.15s ease;">
              <input type="radio" name="new-tpl-foundation" value="dark_cctv" style="margin-top:2px;">
              <div>
                <div style="font-size:11.5px;font-weight:700;color:var(--tx);">Dark CCTV / Security</div>
                <div style="font-size:10px;color:#9ca3af;line-height:1.3;">Navy dark theme with high-contrast borders and security accents.</div>
              </div>
            </label>

            <label class="new-tpl-choice" data-style="emerald" style="display:flex;align-items:flex-start;gap:8px;padding:9px 10px;border-radius:8px;border:1px solid var(--bd);background:var(--bg);cursor:pointer;transition:all 0.15s ease;">
              <input type="radio" name="new-tpl-foundation" value="emerald" style="margin-top:2px;">
              <div>
                <div style="font-size:11.5px;font-weight:700;color:var(--tx);">Emerald Enterprise</div>
                <div style="font-size:10px;color:#9ca3af;line-height:1.3;">Forest emerald accents for commercial IT contracts.</div>
              </div>
            </label>

            <label class="new-tpl-choice" data-style="current" style="display:flex;align-items:flex-start;gap:8px;padding:9px 10px;border-radius:8px;border:1px solid var(--bd);background:var(--bg);cursor:pointer;transition:all 0.15s ease;">
              <input type="radio" name="new-tpl-foundation" value="current" style="margin-top:2px;">
              <div>
                <div style="font-size:11.5px;font-weight:700;color:var(--tx);">Current Canvas Design</div>
                <div style="font-size:10px;color:#9ca3af;line-height:1.3;">Clone whatever is actively loaded on your canvas right now.</div>
              </div>
            </label>
          </div>
        </div>
      `;

      confirmBtn.innerHTML = `<span>Create & Open Template</span>`;
      confirmBtn.className = 'customizer-modal-btn btn-confirm';
      confirmBtn.style.background = '#000000';
      confirmBtn.style.borderColor = '#334155';

      overlay.classList.remove('hide');

      const nameInp = $('new-tpl-name-input');
      const choices = bodyEl.querySelectorAll('.new-tpl-choice');
      choices.forEach(lbl => {
        lbl.onclick = () => {
          choices.forEach(c => {
            c.style.borderColor = 'var(--bd)';
            c.style.background = 'var(--bg)';
            c.classList.remove('is-selected');
          });
          lbl.style.borderColor = '#ffffff';
          lbl.style.background = 'rgba(255,255,255,0.08)';
          lbl.classList.add('is-selected');
          const radio = lbl.querySelector('input[type="radio"]');
          if (radio) radio.checked = true;
        };
      });

      const onConfirm = (ev) => {
        if (ev) ev.stopPropagation();
        const chosenName = nameInp ? nameInp.value.trim() : '';
        if (!chosenName) {
          nameInp.focus();
          return;
        }
        const selRadio = bodyEl.querySelector('input[name="new-tpl-foundation"]:checked');
        const chosenStyle = selRadio ? selRadio.value : 'official';
        cleanup();
        resolve({ name: chosenName, style: chosenStyle });
      };

      const onCancel = (ev) => {
        if (ev) ev.stopPropagation();
        cleanup();
        resolve(null);
      };

      const onOverlayClick = (ev) => {
        if (ev.target === overlay) onCancel(ev);
      };

      const cleanup = () => {
        overlay.classList.add('hide');
        if (cardEl) {
          cardEl.style.width = '';
          cardEl.style.maxWidth = '';
        }
        confirmBtn.removeEventListener('click', onConfirm);
        if (cancelBtn) cancelBtn.removeEventListener('click', onCancel);
        if (closeBtn) closeBtn.removeEventListener('click', onCancel);
        overlay.removeEventListener('click', onOverlayClick);
      };

      confirmBtn.addEventListener('click', onConfirm);
      if (cancelBtn) cancelBtn.addEventListener('click', onCancel);
      if (closeBtn) closeBtn.addEventListener('click', onCancel);
      overlay.addEventListener('click', onOverlayClick);

      if (nameInp) {
        setTimeout(() => {
          nameInp.focus();
          nameInp.select();
        }, 50);
        nameInp.onkeydown = (e) => {
          e.stopPropagation();
          if (e.key === 'Enter') onConfirm(e);
          if (e.key === 'Escape') onCancel(e);
        };
      }
    });
  }

  async function createNewTemplateFlow() {
    const res = await showCreateNewTemplateModal();
    if (!res || !res.name) return;
    const cleanName = res.name.trim();
    if (!cleanName) return;

    if (TPL[cleanName] || (customTemplates && customTemplates[cleanName])) {
      const overwrite = await showConfirmModal({
        title: 'Overwrite Template?',
        message: `A template named "<strong>${cleanName}</strong>" already exists. Overwrite it?`,
        confirmText: 'Overwrite',
        danger: true
      });
      if (!overwrite) return;
    }

    let templateData = null;
    const style = res.style || 'official';

    if (style === 'current') {
      templateData = JSON.parse(JSON.stringify(els));
    } else if (style === 'no_signature') {
      const base = getOfficialSampleTemplate();
      templateData = base.filter(e => {
        const id = String(e.id || '').toLowerCase();
        const text = String(e.text || '').toLowerCase();
        if (id.includes('stamp') || id.includes('signature') || id.includes('signline')) return false;
        if (text.includes('authorized signature') || text.includes('issued by') || text.includes('founder solution architect')) return false;
        return true;
      });
    } else if (style === 'modern_blue') {
      templateData = typeof TPL['Modern blue'] === 'function' ? TPL['Modern blue']() : getOfficialSampleTemplate();
    } else if (style === 'dark_cctv') {
      templateData = typeof TPL['Corporate navy'] === 'function' ? TPL['Corporate navy']() : (typeof TPL['Bold sidebar'] === 'function' ? TPL['Bold sidebar']() : getOfficialSampleTemplate());
    } else if (style === 'emerald') {
      templateData = typeof TPL['Emerald modern'] === 'function' ? TPL['Emerald modern']() : getOfficialSampleTemplate();
    } else if (style === 'blank') {
      templateData = [
        R_(30, 20, 734, 44, '#0f172a', 6),
        T_(44, 28, 400, 28, cleanName.toUpperCase(), 16, '#ffffff', 1),
        mk('table', { x: 30, y: 80, w: 734, h: 360, size: 11, html: TT }),
        R_(400, 460, 364, 40, '#0f172a', 4),
        T_(420, 470, 200, 20, 'TOTAL (LKR):', 16, '#ffffff', 1),
        T_(600, 470, 150, 20, '0.00', 16, '#ffffff', 1, { al: 'right' })
      ];
    } else {
      templateData = getOfficialSampleTemplate();
    }

    templateData = ensureTotalsParity(templateData);

    customTemplates[cleanName] = templateData;
    TPL[cleanName] = () => JSON.parse(JSON.stringify(templateData));
    currentTplName = cleanName;
    updateHeaderCurrentTemplate();

    const now = Date.now();
    try {
      localStorage.setItem('inv-design', JSON.stringify(templateData));
      localStorage.setItem('inv-design-tpl', cleanName);
      localStorage.setItem('inv-design-time', String(now));
      localStorage.setItem('inv-custom-templates', JSON.stringify(customTemplates));
    } catch (_) {}

    if (store?.settings) {
      store.settings.activeBetaTemplate = cleanName;
      store.settings.activeBetaDesign = templateData;
      store.settings.activeBetaDesignUpdatedAt = now;
      if (!store.settings.betaInvoiceTemplates) store.settings.betaInvoiceTemplates = {};
      store.settings.betaInvoiceTemplates[cleanName] = templateData;
      if (store.settings.deletedIds) {
        delete store.settings.deletedIds[`tpl:${cleanName}`];
        delete store.settings.deletedIds[`tpl:${cleanName.replace(/[.#$\[\]\/]/g, '_')}`];
      }
    }

    if (store?.markTemplateSaved) store.markTemplateSaved(cleanName);
    saveCustomTemplates();
    if (store?.syncBetaTemplatesToCustomTemplates) {
      store.syncBetaTemplatesToCustomTemplates(true);
    }

    els = templateData;
    uid = Math.max(1000, ...els.map((e) => +e.id || 0)) + 1;
    sel.clear();
    render();
    snap();
    renderTplPanel();
    toast(`Created new template: ${cleanName}`);
  }

  async function saveCurrentAsTemplate() {
    const name = await showPromptModal({
      title: 'Save Current as Template',
      message: 'Enter a name for this new invoice template:',
      defaultValue: 'TECH TRIBE OFFICIAL',
      placeholder: 'Template name...'
    });
    if (!name || !name.trim()) return;
    const cleanName = name.trim();
    if (TPL[cleanName]) {
      const overwrite = await showConfirmModal({
        title: 'Overwrite Template?',
        message: `A template named "<strong>${cleanName}</strong>" already exists. Overwrite it?`,
        confirmText: 'Overwrite',
        danger: true
      });
      if (!overwrite) return;
    }
    const templateData = JSON.parse(JSON.stringify(els));
    customTemplates[cleanName] = templateData;
    TPL[cleanName] = () => JSON.parse(JSON.stringify(templateData));
    currentTplName = cleanName;
    updateHeaderCurrentTemplate();

    const now = Date.now();
    try {
      localStorage.setItem('inv-design', JSON.stringify(templateData));
      localStorage.setItem('inv-design-tpl', cleanName);
      localStorage.setItem('inv-design-time', String(now));
      localStorage.setItem('inv-custom-templates', JSON.stringify(customTemplates));
    } catch (_) {}

    if (store?.settings) {
      store.settings.activeBetaTemplate = cleanName;
      store.settings.activeBetaDesign = templateData;
      store.settings.activeBetaDesignUpdatedAt = now;
      if (!store.settings.betaInvoiceTemplates) store.settings.betaInvoiceTemplates = {};
      store.settings.betaInvoiceTemplates[cleanName] = templateData;
      if (store.settings.deletedIds) {
        delete store.settings.deletedIds[`tpl:${cleanName}`];
        delete store.settings.deletedIds[`tpl:${cleanName.replace(/[.#$\[\]\/]/g, '_')}`];
      }
    }
    if (store?.markTemplateSaved) store.markTemplateSaved(cleanName);
    saveCustomTemplates();
    render();
    snap();
    renderTplPanel();
    toast(`Saved as template: ${cleanName}`);
  }

  let tplSubTab = 'active'; // 'active' or 'bin'
  let seeAllRecents = false;
  let tplSearchQuery = '';

  function getTemplateBadge(k) {
    const isOfficial = isOfficialMainTemplate(k);
    if (isOfficial) return '<span class="canva-card-badge" style="background:#dc2626;color:#ffffff;font-weight:900;">OFFICIAL</span>';
    if (customTemplates && customTemplates[k]) return '<span class="canva-card-badge">CUSTOM</span>';
    const lower = (k || '').toLowerCase();
    if (lower.includes('pro') || lower.includes('executive') || lower.includes('navy') || lower.includes('ruby')) {
      return '<span class="canva-card-badge">PRO</span>';
    }
    return '<span class="canva-card-badge">EDU</span>';
  }

  function renderTplPanel() {
    const p = $('panel');
    if (!p || AP !== 'tpl') return;

    const prevScrollTop = p.scrollTop;
    const deletedList = getDeletedTemplates();

    function getActiveTemplateKeys() {
      const seen = new Set();
      const keys = [];
      keys.push('Official Authentic A4 Print');
      seen.add('official authentic a4 print');
      seen.add('official a4 print');
      seen.add('official a4 print (authentic)');
      seen.add('sample');
      seen.add('final template 20/10/2026');

      Object.keys(TPL).forEach(k => {
        const lower = k.toLowerCase();
        if (!seen.has(lower) && !seen.has(k)) {
          seen.add(lower);
          seen.add(k);
          if (!(store?.isTemplateDeleted && store.isTemplateDeleted(k))) {
            keys.push(k);
          }
        }
      });
      if (typeof customTemplates === 'object' && customTemplates) {
        Object.keys(customTemplates).forEach(k => {
          const lower = k.toLowerCase();
          if (!seen.has(lower) && !seen.has(k)) {
            seen.add(lower);
            seen.add(k);
            if (!(store?.isTemplateDeleted && store.isTemplateDeleted(k))) {
              keys.push(k);
            }
          }
        });
      }
      return keys;
    }

    const activeKeysCount = Math.max(1, getActiveTemplateKeys().length);

    if (Object.keys(TPL).length === 0) {
      TPL['Official Authentic A4 Print'] = () => getOfficialSampleTemplate();
      customTemplates['Official Authentic A4 Print'] = getOfficialSampleTemplate();
    }

    p.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;gap:6px;">
        <div style="display:inline-flex;background:#252627;padding:3px;border-radius:8px;border:1px solid #383a3f;">
          <button id="tab-tpl-active" style="padding:4px 10px;font-size:11px;font-weight:700;border:none;border-radius:6px;cursor:pointer;background:${tplSubTab === 'active' ? '#8b5cf6' : 'transparent'};color:${tplSubTab === 'active' ? '#fff' : '#9ca3af'};transition:0.15s;">
            Templates (${activeKeysCount})
          </button>
          <button id="tab-tpl-bin" style="padding:4px 10px;font-size:11px;font-weight:700;border:none;border-radius:6px;cursor:pointer;background:${tplSubTab === 'bin' ? '#8b5cf6' : 'transparent'};color:${tplSubTab === 'bin' ? '#fff' : '#9ca3af'};display:inline-flex;align-items:center;gap:4px;transition:0.15s;">
            Bin (${deletedList.length})
          </button>
        </div>
        ${tplSubTab === 'active' ? `
          <div style="display:flex;align-items:center;gap:5px;">
            <button id="btn-create-new-tpl" style="margin:0;padding:5px 11px;font-size:11px;font-weight:800;background:linear-gradient(135deg, #10b981 0%, #059669 100%);color:#fff;border:none;border-radius:6px;cursor:pointer;display:inline-flex;align-items:center;gap:4px;box-shadow:0 2px 8px rgba(16,185,129,0.4);" title="Create a brand new custom template with unique design">
              ${ICONS.plus} <span>New</span>
            </button>
            <button id="btn-open-compare-tool" style="margin:0;padding:5px 8px;font-size:11px;font-weight:700;background:#252627;color:#a5b4fc;border:1px solid #4338ca;border-radius:6px;cursor:pointer;display:inline-flex;align-items:center;gap:4px;" title="Compare and sync changes between templates">
              <span>Sync</span>
            </button>
            <button id="save-current-tpl-btn" style="margin:0;padding:5px 8px;font-size:11px;font-weight:700;background:#252627;color:#d1d5db;border:1px solid #383a3f;border-radius:6px;cursor:pointer;display:inline-flex;align-items:center;gap:4px;" title="Save current canvas as template">
              <span>Save As...</span>
            </button>
          </div>
        ` : ''}
      </div>

      ${tplSubTab === 'active' && selectedTplKeys.size > 0 ? `
        <div id="tpl-multi-select-banner" style="background:linear-gradient(135deg, #1e1b4b 0%, #312e81 100%);border:1px solid #6366f1;border-radius:8px;padding:8px 10px;margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:8px;box-shadow:0 4px 14px rgba(99,102,241,0.3);">
          <div style="display:flex;align-items:center;gap:6px;min-width:0;">
            <span style="font-size:14px;"></span>
            <div style="font-size:11px;font-weight:700;color:#e0e7ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              ${selectedTplKeys.size} template${selectedTplKeys.size > 1 ? 's' : ''} selected
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
            <button id="btn-trigger-compare-sync" style="padding:5px 10px;font-size:11px;font-weight:800;background:linear-gradient(135deg, #6366f1 0%, #4f46e5 100%);color:#fff;border:none;border-radius:6px;cursor:pointer;display:inline-flex;align-items:center;gap:4px;box-shadow:0 2px 8px rgba(99,102,241,0.5);" title="Compare differences and merge styles across templates">
              <span>Compare & Sync</span>
            </button>
            <button id="btn-clear-template-selection" style="padding:4px 6px;font-size:11px;color:#a5b4fc;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.15);border-radius:5px;cursor:pointer;" title="Clear selection">
              
            </button>
          </div>
        </div>
      ` : ''}

      ${tplSubTab === 'active' ? `
        <div class="canva-search-bar">
          <span style="color:#9ca3af;font-size:13px;display:flex;align-items:center;"></span>
          <input type="text" id="tpl-search-input" placeholder="Search templates..." value="${tplSearchQuery ? tplSearchQuery.replace(/"/g, '&quot;') : ''}">
          ${tplSearchQuery ? `<button id="btn-clear-search" style="background:none;border:none;color:#9ca3af;cursor:pointer;padding:0 4px;font-size:13px;display:flex;align-items:center;">Close</button>` : ''}
        </div>

        <div id="tpl-sections-container"></div>
      ` : `
        <p style="margin:0 0 10px;font-size:10.5px;color:#9ca3af;line-height:1.35;">
          Templates deleted from the customizer are preserved in the cloud Recycle Bin and can be restored anytime.
        </p>
        <div id="tpl-bin-list" style="display:flex;flex-direction:column;gap:8px;">
          ${deletedList.length === 0 ? `
            <div style="text-align:center;padding:2.5rem 1rem;color:#9ca3af;background:#252627;border:1px dashed #383a3f;border-radius:8px;">
              <div style="font-size:2.2rem;margin-bottom:6px;opacity:0.7;"></div>
              <div style="font-size:12px;font-weight:700;color:#f3f4f6;">Recycle Bin is Empty</div>
              <div style="font-size:10.5px;color:#9ca3af;margin-top:3px;">Deleted templates can be restored from here safely.</div>
            </div>
          ` : deletedList.map(item => `
            <div style="padding:10px 12px;border:1px solid #383a3f;background:#252627;border-radius:8px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <div style="flex:1;min-width:0;">
                <div style="font-size:12px;font-weight:700;color:#f3f4f6;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${item.title || item.data?.name || 'Untitled Template'}</div>
                <div style="font-size:10px;color:#9ca3af;margin-top:2px;">${item.meta || 'Invoice Template'}</div>
                <div style="font-size:9.5px;color:#9ca3af;margin-top:1px;">Deleted: ${new Date(item.deletedAt).toLocaleDateString()} ${new Date(item.deletedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
              </div>
              <div style="display:flex;align-items:center;gap:4px;flex-shrink:0;">
                <button class="bin-restore-tpl-btn" data-id="${item.id}" style="padding:5px 9px;font-size:10.5px;font-weight:700;background:rgba(16,185,129,0.15);color:#10b981;border:1px solid rgba(16,185,129,0.35);border-radius:5px;cursor:pointer;display:inline-flex;align-items:center;gap:3px;" title="Restore template to active list">
                  <span>Restore</span>
                </button>
                <button class="bin-purge-tpl-btn" data-id="${item.id}" style="padding:5px 7px;font-size:10.5px;font-weight:700;background:rgba(239,68,68,0.12);color:#ef4444;border:1px solid rgba(239,68,68,0.3);border-radius:5px;cursor:pointer;" title="Permanently delete forever">
                  ${ICONS.trash}
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      `}
    `;

    const tabActiveBtn = p.querySelector('#tab-tpl-active');
    if (tabActiveBtn) {
      tabActiveBtn.onclick = () => {
        tplSubTab = 'active';
        renderTplPanel();
      };
    }
    const tabBinBtn = p.querySelector('#tab-tpl-bin');
    if (tabBinBtn) {
      tabBinBtn.onclick = () => {
        tplSubTab = 'bin';
        renderTplPanel();
      };
    }

    p.querySelectorAll('.bin-restore-tpl-btn').forEach(btn => {
      btn.onclick = () => recoverDeletedTemplate(btn.dataset.id);
    });
    p.querySelectorAll('.bin-purge-tpl-btn').forEach(btn => {
      btn.onclick = () => permanentlyDeleteTemplate(btn.dataset.id);
    });

    if (tplSubTab !== 'active') return;

    const createNewBtn = p.querySelector('#btn-create-new-tpl');
    if (createNewBtn) createNewBtn.onclick = createNewTemplateFlow;

    const compareToolBtn = p.querySelector('#btn-open-compare-tool');
    if (compareToolBtn) {
      compareToolBtn.onclick = () => openCompareAndSyncModal(Array.from(selectedTplKeys));
    }
    const triggerCompareBtn = p.querySelector('#btn-trigger-compare-sync');
    if (triggerCompareBtn) {
      triggerCompareBtn.onclick = () => openCompareAndSyncModal(Array.from(selectedTplKeys));
    }
    const clearSelBtn = p.querySelector('#btn-clear-template-selection');
    if (clearSelBtn) {
      clearSelBtn.onclick = () => {
        selectedTplKeys.clear();
        renderTplPanel();
      };
    }

    const saveBtn = p.querySelector('#save-current-tpl-btn');
    if (saveBtn) saveBtn.onclick = saveCurrentAsTemplate;

    const searchInput = p.querySelector('#tpl-search-input');
    if (searchInput) {
      searchInput.oninput = (e) => {
        tplSearchQuery = e.target.value.toLowerCase().trim();
        renderSections();
      };
    }
    const clearSearchBtn = p.querySelector('#btn-clear-search');
    if (clearSearchBtn) {
      clearSearchBtn.onclick = () => {
        tplSearchQuery = '';
        renderTplPanel();
      };
    }

    function createCanvaCard(k) {
      const isOfficial = (k === 'Official Authentic A4 Print' || k === 'Official A4 Print' || k === 'Official A4 Print (Authentic)' || k === 'sample' || k === 'Sample' || k === 'Final Template 20/10/2026');
      const isActive = currentTplName === k || (isOfficial && (currentTplName === 'sample' || currentTplName === 'Official Authentic A4 Print'));
      const isSelected = selectedTplKeys.has(k);

      const card = document.createElement('div');
      card.className = 'canva-card' + (isActive ? ' is-active' : '') + (isSelected ? ' is-multi-selected' : '');
      card.title = `Click to load: ${k}`;

      // Thumbnail
      const th = document.createElement('div');
      th.className = 'canva-th';

      // Checkbox for Compare & Sync
      const selectBox = document.createElement('div');
      selectBox.className = 'canva-card-select-box' + (isSelected ? ' is-checked' : '');
      selectBox.title = isSelected ? 'Deselect template' : 'Select template to compare';
      selectBox.innerHTML = isSelected ? 'Done' : '';
      selectBox.onclick = (e) => {
        e.stopPropagation();
        if (selectedTplKeys.has(k)) {
          selectedTplKeys.delete(k);
        } else {
          selectedTplKeys.add(k);
        }
        renderTplPanel();
      };
      th.appendChild(selectBox);

      const innerDiv = document.createElement('div');
      innerDiv.className = 'canva-th-sheet';
      try {
        const sampleEls = getTplElements(k, k !== currentTplName);
        sampleEls.forEach((e) => innerDiv.appendChild(build(e)));
      } catch (_) {}
      th.appendChild(innerDiv);

      // Badge pill pinned at bottom right (e.g. EDU or OFFICIAL)
      const badgeWrap = document.createElement('div');
      badgeWrap.innerHTML = getTemplateBadge(k);
      if (badgeWrap.firstElementChild) {
        th.appendChild(badgeWrap.firstElementChild);
      }

      // Card footer
      const footer = document.createElement('div');
      footer.className = 'canva-card-footer';

      const officialDisplayName = store?.settings?.officialTemplateDisplayName || 'Official Authentic A4 Print';
      const isProtectedFromDelete = isOfficialMainTemplate(k);

      const titleSpan = document.createElement('span');
      titleSpan.className = 'canva-card-title';
      titleSpan.textContent = isOfficial ? officialDisplayName : k;
      titleSpan.title = `${isOfficial ? officialDisplayName : k} (Double-click or edit icon to rename)`;

      titleSpan.ondblclick = (e) => {
        e.stopPropagation();
        startRenameTpl(k, titleSpan);
      };

      const actions = document.createElement('div');
      actions.className = 'canva-card-actions';

      // Clone
      const cloneBtn = document.createElement('button');
      cloneBtn.className = 'canva-action-btn';
      cloneBtn.innerHTML = ICONS.clone;
      cloneBtn.title = 'Clone / Duplicate';
      cloneBtn.onclick = (e) => {
        e.stopPropagation();
        cloneTpl(k);
      };

      // Rename (Enabled for both Official Authentic A4 Print and TECH TRIBE (Quotation))
      const renameBtn = document.createElement('button');
      renameBtn.className = 'canva-action-btn';
      renameBtn.innerHTML = ICONS.edit;
      renameBtn.title = 'Rename template';
      renameBtn.onclick = async (e) => {
        e.stopPropagation();
        const currentDisplay = isOfficial ? officialDisplayName : k;
        const newName = await showPromptModal({
          title: 'Rename Template',
          message: `Enter new name for "<strong>${currentDisplay}</strong>":`,
          defaultValue: currentDisplay,
          placeholder: 'Template name...'
        });
        if (newName !== null) {
          renameTpl(k, newName);
        }
      };

      actions.appendChild(cloneBtn);
      actions.appendChild(renameBtn);

      // Delete button: REMOVED ONLY for Official Authentic A4 Print and TECH TRIBE (Quotation)
      if (!isProtectedFromDelete) {
        const delBtn = document.createElement('button');
        delBtn.className = 'canva-action-btn';
        delBtn.innerHTML = ICONS.trash;
        delBtn.title = 'Delete template';
        delBtn.onclick = (e) => {
          e.stopPropagation();
          deleteTpl(k);
        };
        actions.appendChild(delBtn);
      }

      footer.appendChild(titleSpan);
      footer.appendChild(actions);

      card.appendChild(th);
      card.appendChild(footer);

      card.onclick = (e) => {
        if (e.target.closest('.canva-action-btn') || e.target.closest('.canva-card-select-box') || e.target.tagName === 'INPUT') return;
        loadT(k);
      };

      return card;
    }

    function renderSections() {
      const container = p.querySelector('#tpl-sections-container');
      if (!container) return;

      // Single unified list of ALL templates
      const seenNames = new Set();
      const sortedKeys = [];

      const allKeys = Array.from(new Set([
        ...Object.keys(TPL),
        ...(typeof customTemplates === 'object' && customTemplates ? Object.keys(customTemplates) : []),
        ...(store?.settings?.betaInvoiceTemplates && typeof store.settings.betaInvoiceTemplates === 'object' ? Object.keys(store.settings.betaInvoiceTemplates) : [])
      ])).filter(k => !LEGACY_TEMPLATE_NAMES.has(k));

      allKeys.forEach((k) => {
        const lower = k.toLowerCase();
        if (!seenNames.has(lower) && !seenNames.has(k)) {
          seenNames.add(lower);
          seenNames.add(k);
          if (!(store?.isTemplateDeleted && store.isTemplateDeleted(k))) {
            if (!TPL[k] && customTemplates && customTemplates[k]) {
              TPL[k] = () => JSON.parse(JSON.stringify(customTemplates[k]));
            } else if (!TPL[k] && store?.settings?.betaInvoiceTemplates?.[k]) {
              TPL[k] = () => JSON.parse(JSON.stringify(store.settings.betaInvoiceTemplates[k]));
            }
            sortedKeys.push(k);
          }
        }
      });

      // Handle search mode
      if (tplSearchQuery) {
        const matched = sortedKeys.filter(k => k.toLowerCase().includes(tplSearchQuery));
        container.innerHTML = `
          <div class="canva-section-header">
            <h4 class="canva-section-title">Search Results (${matched.length})</h4>
          </div>
          <div class="canva-grid" id="tg-search"></div>
        `;
        const searchGrid = container.querySelector('#tg-search');
        if (matched.length === 0) {
          searchGrid.innerHTML = `
            <div style="grid-column:1/-1;text-align:center;padding:2rem 1rem;color:#9ca3af;font-size:12px;">
              No templates found matching "${tplSearchQuery}"
            </div>
          `;
        } else {
          matched.forEach(k => searchGrid.appendChild(createCanvaCard(k)));
        }
        updateThScale();
        return;
      }

      // Single unified list of ALL templates (Stable order, no re-shuffling on select)
      container.innerHTML = `
        <div class="canva-section-header">
          <h4 class="canva-section-title">All Templates (${sortedKeys.length})</h4>
        </div>
        <div class="canva-grid" id="tg-all-templates"></div>
      `;

      const allGrid = container.querySelector('#tg-all-templates');
      if (sortedKeys.length === 0) {
        allGrid.innerHTML = `
          <div style="grid-column:1/-1;text-align:center;padding:2rem 1rem;color:#9ca3af;font-size:12px;line-height:1.5;">
            No templates saved.<br>Start designing on the blank A4 page or click <b>+ New</b>.
          </div>
        `;
      } else {
        sortedKeys.forEach(k => allGrid.appendChild(createCanvaCard(k)));
      }

      updateThScale();
    }

    renderSections();

    // Automatically scale inner thumbnail sheet to fill 100% of card width with 0 extra space
    function updateThScale() {
      const allTh = p.querySelectorAll('.canva-th');
      if (!allTh || allTh.length === 0) return;
      const firstTh = allTh[0];
      const w = firstTh.getBoundingClientRect().width || firstTh.clientWidth;
      if (w > 10) {
        const scale = (w / 794).toFixed(5);
        p.style.setProperty('--th-scale', scale);
      }
    }
    requestAnimationFrame(updateThScale);
    setTimeout(updateThScale, 50);
    setTimeout(updateThScale, 200);

    // Restore scroll position so user doesn't jump to the top after an action
    if (prevScrollTop > 0) {
      p.scrollTop = prevScrollTop;
      requestAnimationFrame(() => { p.scrollTop = prevScrollTop; });
    }

    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => updateThScale());
      ro.observe(p);
    }
  }

  // Panels
  const RAIL = [
    ['tpl', ICONS.design, 'Design'],
    ['el', ICONS.elements, 'Elements'],
    ['tx', ICONS.text, 'Text'],
    ['up', ICONS.uploads, 'Uploads'],
    ['guide', '', 'Blueprint'],
    ['wm', ICONS.watermark, 'Watermark'],
    ['ft', ICONS.footer, 'Footer'],
    ['doc', ICONS.settings, 'Settings'],
    ['lyr', ICONS.layers, 'Layers']
  ];
  let AP = 'tpl';

  const railEl = $('rail');
  if (railEl) {
    railEl.innerHTML = RAIL.map(
      (r) => `<button id="r_${r[0]}" onclick="panel('${r[0]}')"><span>${r[1]}</span>${r[2]}</button>`
    ).join('');
  }

  const sh = (k, st) => `<button class="shp" onclick="add('${k}')"><i style="${st}"></i></button>`;

  function panel(n, force) {
    const p = $('panel');
    if (!p) return;
    if (n && n === AP && !force && !p.classList.contains('hide')) {
      p.classList.add('hide');
      AP = null;
      RAIL.forEach((r) => {
        const b = $('r_' + r[0]);
        if (b) b.classList.remove('on');
      });
      setTimeout(fit, 0);
      return;
    }
    AP = n;
    p.classList.toggle('hide', !n);
    RAIL.forEach((r) => {
      const b = $('r_' + r[0]);
      if (b) b.classList.toggle('on', r[0] === n);
    });
    if (!n) {
      setTimeout(fit, 0);
      return;
    }

    if (n === 'tpl') {
      renderTplPanel();
    }

    if (n === 'el') {
      p.innerHTML =
        '<h3 style="display:flex;align-items:center;gap:6px;">' + ICONS.elements + ' <span>Elements</span></h3><h4>Shapes</h4><div class="grid">' +
        sh('rect', 'width:50px;height:32px') +
        sh('round', 'width:50px;height:32px;border-radius:10px') +
        sh('circle', 'width:40px;height:40px;border-radius:50%') +
        sh('tri', 'width:42px;height:38px;clip-path:polygon(50% 0,100% 100%,0 100%)') +
        sh('star', 'width:44px;height:42px;clip-path:' + CP.star) +
        sh('line', 'width:60px;height:3px') +
        sh('wave', 'width:60px;height:24px;border-radius:50% 50% 0 0') +
        sh('wave2', 'width:60px;height:24px;border-radius:50% 50% 0 0;background:#2563eb') +
        '</div><h4>Official Invoice blocks</h4>' +
        '<button class="pb" onclick="add(\'table\')">' + ICONS.table + ' <span>Item table</span></button>' +
        '<button class="pb" onclick="add(\'total\')">' + ICONS.badge + ' <span>Total badge</span></button>' +
        '<button class="pb" onclick="add(\'bill\')">' + ICONS.user + ' <span>Bill-to block</span></button>' +
        '<button class="pb" onclick="add(\'from\')">' + ICONS.building + ' <span>From / company block</span></button>' +
        '<button class="pb" onclick="add(\'meta\')">' + ICONS.fileText + ' <span>Invoice # & Date box</span></button>' +
        '<button class="pb" onclick="add(\'bank\')">' + ICONS.bank + ' <span>Bank payment details</span></button>' +
        '<button class="pb" onclick="add(\'terms\')">' + ICONS.shield + ' <span>Warranty terms block</span></button>' +
        '<h4>Official Assets</h4>' +
        '<button class="pb" onclick="add(\'logo\')">' + ICONS.image + ' <span>Company Logo</span></button>' +
        '<button class="pb" onclick="add(\'stamp\')">' + ICONS.stamp + ' <span>Official Stamp</span></button>' +
        '<button class="pb" onclick="add(\'sig\')">' + ICONS.signature + ' <span>Authorized Signature</span></button>' +
        '<button class="pb" onclick="add(\'foot\')">' + ICONS.image + ' <span>Footer Banner</span></button>';
    }

    if (n === 'tx') {
      const curTblFont = parseInt(store?.settings?.invoiceCustomizer?.tableFontSize || '10', 10);
      const curRows = parseInt(store?.settings?.invoiceCustomizer?.rowsPerPage || '15', 10);
      p.innerHTML =
        '<h3 style="display:flex;align-items:center;gap:6px;">' + ICONS.text + ' <span>Text & Typography</span></h3>' +
        '<button class="pb" style="font-size:18px;font-weight:700" onclick="add(\'h1\')">Add a heading</button>' +
        '<button class="pb" style="font-size:14px;font-weight:700" onclick="add(\'h2\')">Add a subheading</button>' +
        '<button class="pb" onclick="add(\'body\')">Add body text</button>' +
        '<h4>Invoice fields</h4>' +
        '<button class="pb" onclick="add(\'inv\')">Invoice #</button>' +
        '<button class="pb" onclick="add(\'date\')">Date</button>' +
        '<button class="pb" onclick="add(\'note\')">Thank-you / payment note</button>' +
        '<div style="margin-top:14px;border:1px solid var(--bd);border-radius:8px;padding:10px;background:var(--bg);">' +
          '<div style="font-size:11px;font-weight:800;color:var(--tx);margin-bottom:8px;display:flex;align-items:center;gap:4px;">' +
            '<span></span> <span>Text Spacing (Selected Text)</span>' +
          '</div>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">' +
            '<span style="font-size:10.5px;color:var(--mu);">Letter Spacing:</span>' +
            '<b id="beta-tx-lsp-val" style="color:var(--ac);font-size:11px;font-family:monospace;">0px</b>' +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:6px;margin-bottom:8px;">' +
            '<button class="pb" style="padding:2px 6px;margin:0;font-size:11px;font-weight:800;" onclick="changeLetterSpacing(-0.5)">−</button>' +
            '<input type="range" id="beta-tx-lsp-slider" min="-3" max="30" step="0.5" value="0" style="flex:1;cursor:pointer;" oninput="setLetterSpacingFromSlider(this.value)" />' +
            '<button class="pb" style="padding:2px 6px;margin:0;font-size:11px;font-weight:800;" onclick="changeLetterSpacing(0.5)">+</button>' +
          '</div>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">' +
            '<span style="font-size:10.5px;color:var(--mu);">Line Spacing:</span>' +
            '<b id="beta-tx-lh-val" style="color:var(--ac);font-size:11px;font-family:monospace;">1.35</b>' +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:6px;">' +
            '<button class="pb" style="padding:2px 6px;margin:0;font-size:11px;font-weight:800;" onclick="changeLineHeight(-0.05)">−</button>' +
            '<input type="range" id="beta-tx-lh-slider" min="0.8" max="2.8" step="0.05" value="1.35" style="flex:1;cursor:pointer;" oninput="setLineHeightFromSlider(this.value)" />' +
            '<button class="pb" style="padding:2px 6px;margin:0;font-size:11px;font-weight:800;" onclick="changeLineHeight(0.05)">+</button>' +
          '</div>' +
        '</div>' +
        '<div style="margin-top:10px;border:1px solid var(--bd);border-radius:8px;padding:10px;background:var(--bg);">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
            '<span style="font-size:11px;font-weight:800;color:var(--tx);display:flex;align-items:center;gap:4px;">' + ICONS.chart + ' <span>Table Font Size</span></span>' +
            '<b id="beta-tx-tbl-font-val" style="color:var(--ac);font-size:11px;font-family:monospace;">' + curTblFont + 'px</b>' +
          '</div>' +
          '<input type="range" id="beta-tx-tbl-font-slider" min="8" max="20" step="1" value="' + curTblFont + '" style="width:100%;cursor:pointer;" />' +
          '<div style="margin-top:8px;border-top:1px solid var(--bd);padding-top:8px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">' +
              '<span style="font-size:11px;font-weight:800;color:var(--tx);display:flex;align-items:center;gap:4px;">' + ICONS.table + ' <span>Rows Per Sheet:</span></span>' +
              '<b id="beta-tx-rows-val" style="font-size:11.5px;font-family:monospace;color:var(--ac);">' + curRows + '</b>' +
            '</div>' +
            '<div style="display:flex;gap:4px;margin-top:4px;">' +
              '<button class="beta-tx-preset-btn pb" data-rows="10" style="flex:1;margin:0;padding:3px;font-size:10px;text-align:center;font-weight:700;justify-content:center;">10 Rows</button>' +
              '<button class="beta-tx-preset-btn pb" data-rows="15" style="flex:1;margin:0;padding:3px;font-size:10px;text-align:center;font-weight:700;justify-content:center;">15 Rows</button>' +
              '<button class="beta-tx-preset-btn pb" data-rows="20" style="flex:1;margin:0;padding:3px;font-size:10px;text-align:center;font-weight:700;justify-content:center;">20 Rows</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<p style="color:var(--mu);font-size:11.5px;margin-top:12px;line-height:1.4">Tip: double-click any text or table on the page to edit it directly.</p>';

      const tfSlider = $('beta-tx-tbl-font-slider');
      if (tfSlider) {
        tfSlider.oninput = (e) => {
          const val = parseInt(e.target.value, 10);
          const lbl = $('beta-tx-tbl-font-val');
          if (lbl) lbl.textContent = `${val}px`;
          if (!store.settings.invoiceCustomizer) store.settings.invoiceCustomizer = {};
          store.settings.invoiceCustomizer.tableFontSize = `${val}px`;
          els.forEach(el => { if (el.type === 'table') el.size = val; });
          render();
          clearTimeout(T);
          T = setTimeout(snap, 300);
        };
      }

      const setTxRows = (r) => {
        const cl = Math.max(5, Math.min(40, r));
        const lbl = $('beta-tx-rows-val');
        if (lbl) lbl.textContent = cl;
        if (!store.settings.invoiceCustomizer) store.settings.invoiceCustomizer = {};
        store.settings.invoiceCustomizer.rowsPerPage = cl;
        if (typeof store.persist === 'function') store.persist(false);
        toast(`Rows per sheet set to ${cl}`);
      };

      p.querySelectorAll('.beta-tx-preset-btn').forEach(btn => {
        btn.onclick = () => setTxRows(parseInt(btn.dataset.rows, 10));
      });
      syncSpacingUi();
    }

    if (n === 'guide') {
      renderBlueprintGuidePanel();
    }

    if (n === 'wm') {
      renderWatermarkPanel();
    }

    if (n === 'ft') {
      renderFooterPanel();
    }

    if (n === 'doc') {
      renderDocSettingsPanel();
    }

    if (n === 'lyr') {
      renderLayersPanel();
    }

    if (n === 'up') {
      const userAssets = (store?.settings?.invoiceCustomizer?.uploadsLibrary || []).filter(a => a && a.src);
        const isLegacy = (u) => /\/assets\/(stamp\.png|signature\.png|invoice_footer\.png|watermark\.jpeg|pro_knights_logo\.jpg)/i.test(String(u || ''));
        const systemAssets = [
          { name: 'Nintavur Chess Union Logo', src: (!isLegacy(store?.settings?.logoUrl || store?.settings?.logo) && (store?.settings?.logoUrl || store?.settings?.logo)) || '/assets/nintavur_chess_union_logo.png', icon: ICONS.image },
          { name: 'Official Stamp', src: !isLegacy(store?.settings?.stampUrl) ? store?.settings?.stampUrl : '', icon: ICONS.stamp },
          { name: 'Authorized Signature', src: !isLegacy(store?.settings?.signatureUrl) ? store?.settings?.signatureUrl : '', icon: ICONS.signature },
          { name: 'Footer Banner', src: !isLegacy(store?.settings?.footerUrl || store?.settings?.invoiceFooterUrl) ? (store?.settings?.footerUrl || store?.settings?.invoiceFooterUrl) : '', icon: ICONS.image },
          { name: 'Watermark', src: !isLegacy(store?.settings?.watermarkUrl) ? (store?.settings?.watermarkUrl || '/assets/nintavur_chess_union_logo.png') : '/assets/nintavur_chess_union_logo.png', icon: ICONS.watermark }
        ].filter(a => !!a.src);

      p.innerHTML = `
        <h3 style="margin-bottom:12px;display:flex;align-items:center;gap:6px;">${ICONS.uploads} <span>Uploads & Media</span></h3>
        <button class="pb" style="text-align:center;background:var(--ac);color:#fff;font-weight:700;display:flex;align-items:center;justify-content:center;gap:6px;box-shadow:0 2px 8px rgba(0,0,0,0.3);margin-bottom:10px;" onclick="$('f').click()">
          ${ICONS.uploads} <span>Upload Logo / Image</span>
        </button>

        <!-- Drag & Drop Zone -->
        <div id="beta-uploads-dropzone" style="border: 2px dashed var(--ac); border-radius: 8px; padding: 12px 8px; text-align: center; background: rgba(0,0,0,0.06); cursor: pointer; margin-bottom: 14px; transition: 0.15s ease;">
          <div style="display:flex;align-items:center;justify-content:center;margin-bottom:4px;color:var(--ac);">${ICONS.folder}</div>
          <div style="font-weight: 700; font-size: 11px; color: var(--tx);">Drag & Drop Image Here</div>
          <div style="font-size: 10px; color: var(--mu); margin-top: 2px;">Auto-compressed (PNG, JPG, WebP)</div>
        </div>

        <!-- Official System Assets -->
        <div style="font-size: 11px; font-weight: 800; color: var(--mu); text-transform: uppercase; letter-spacing: 0.5px; margin: 12px 0 6px;">
          Official System Assets
        </div>
        <div class="grid" style="grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 16px;">
          ${systemAssets.map((asset, idx) => `
            <div class="tpl-card tpl-asset-card" data-asset-type="system" data-idx="${idx}" style="border: 1px solid var(--bd); border-radius: 6px; padding: 6px; background: var(--bg); cursor: pointer; text-align: center; transition: 0.15s; user-select: none;" title="Click or drag to place ${asset.name} on canvas">
              <div style="height: 52px; display: flex; align-items: center; justify-content: center; background: #fff; border-radius: 4px; border: 1px solid var(--bd); overflow: hidden; padding: 2px; pointer-events: none;">
                <img src="${asset.src}" style="max-width: 100%; max-height: 100%; object-fit: contain; pointer-events: none;" />
              </div>
              <div style="font-size: 10px; font-weight: 700; color: var(--tx); margin-top: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; pointer-events: none; display: flex; align-items: center; justify-content: center; gap: 4px;">
                ${asset.icon} <span>${asset.name}</span>
              </div>
            </div>
          `).join('')}
        </div>

        <!-- User Uploads Library -->
        <div style="display: flex; align-items: center; justify-content: space-between; margin: 12px 0 6px;">
          <span style="font-size: 11px; font-weight: 800; color: var(--mu); text-transform: uppercase; letter-spacing: 0.5px;">Your Uploaded Images</span>
          <span style="font-size: 10px; color: var(--mu); font-weight: 700;">${userAssets.length} saved</span>
        </div>
        ${userAssets.length === 0 ? `
          <div style="font-size: 11px; color: var(--mu); text-align: center; padding: 14px 8px; border: 1px solid var(--bd); border-radius: 6px; background: var(--bg); line-height: 1.4;">
            No custom images uploaded yet.<br>Click above to upload your logo or stamp!
          </div>
        ` : `
          <div class="grid" style="grid-template-columns: 1fr 1fr; gap: 8px;">
            ${userAssets.map((asset, idx) => `
              <div class="tpl-card tpl-asset-card" data-asset-type="user" data-idx="${idx}" style="border: 1px solid var(--bd); border-radius: 6px; padding: 6px; background: var(--bg); position: relative; transition: 0.15s; cursor: pointer; user-select: none;" title="Click or drag to place on canvas">
                <div style="height: 60px; display: flex; align-items: center; justify-content: center; background: #fff; border-radius: 4px; border: 1px solid var(--bd); overflow: hidden; pointer-events: none;">
                  <img src="${asset.src}" style="max-width: 100%; max-height: 100%; object-fit: contain; pointer-events: none;" />
                </div>
                <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 4px;">
                  <span style="font-size: 10px; font-weight: 600; color: var(--tx); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 80px; pointer-events: none;" title="${asset.name}">${asset.name}</span>
                  <button class="tpl-mini-btn tpl-del-btn" onclick="event.stopPropagation(); deleteUploadedAsset('${asset.id}')" title="Delete image from library">${ICONS.trash}</button>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      `;

      // Setup click and drag-and-drop on all asset cards
      p.querySelectorAll('.tpl-asset-card').forEach((card) => {
        const type = card.dataset.assetType;
        const idx = parseInt(card.dataset.idx, 10);
        const asset = type === 'system' ? systemAssets[idx] : userAssets[idx];
        if (!asset || !asset.src) return;

        // Click to add to canvas
        card.onclick = (ev) => {
          if (ev.target.closest('.tpl-del-btn')) return;
          addImageToCanvas(asset.src);
        };

        // Drag to drop on canvas
        card.setAttribute('draggable', 'true');
        card.ondragstart = (ev) => {
          ev.dataTransfer.setData('text/plain', asset.src);
          ev.dataTransfer.effectAllowed = 'copy';
        };
      });

      // Setup dropzone click and drag-drop events
      const dropzone = $('beta-uploads-dropzone');
      if (dropzone) {
        dropzone.onclick = () => $('f').click();
        dropzone.ondragover = (ev) => {
          ev.preventDefault();
          dropzone.style.background = 'rgba(0,0,0,0.12)';
        };
        dropzone.ondragleave = () => {
          dropzone.style.background = 'rgba(0,0,0,0.04)';
        };
        dropzone.ondrop = (ev) => {
          ev.preventDefault();
          dropzone.style.background = 'rgba(0,0,0,0.04)';
          const file = ev.dataTransfer.files?.[0];
          if (file) handleUploadImageFile(file);
        };
      }
    }

    setTimeout(fit, 0);
  }

  // ==========================================================================
  // WATERMARK CONTROLS
  // ==========================================================================
  function findWatermarkElement() {
    return els.find((e) => e.isWatermark || e.id === 'inv-watermark' || (e.type === 'img' && e.src && (e.src.includes('watermark') || (store?.settings?.watermarkUrl && e.src === store.settings.watermarkUrl))));
  }

  function renderWatermarkPanel() {
    const p = $('panel');
    if (!p || AP !== 'wm') return;

    const wmEl = findWatermarkElement();
    const rawWmSrc = wmEl ? wmEl.src : (store?.settings?.watermarkUrl || '');
    const activeWatermarkSrc = (!rawWmSrc || /(watermark\.jpeg|pro_knights_logo\.jpg)/i.test(rawWmSrc)) ? '/assets/nintavur_chess_union_logo.png' : rawWmSrc;
    const isCustomUpload = activeWatermarkSrc && activeWatermarkSrc.startsWith('data:');
    const wmOpacity = wmEl ? Math.round((wmEl.op !== undefined ? wmEl.op : 0.08) * 100) : 8;
    const wmSize = wmEl ? (wmEl.w || 420) : 420;
    const wmRot = wmEl ? (wmEl.rot !== undefined ? wmEl.rot : -10) : -10;
    const wmGrayscale = wmEl ? (wmEl.grayscale !== false) : true;

    p.innerHTML = `
      <h3 style="margin-bottom:8px;font-size:13px;font-weight:700;color:var(--tx);display:flex;align-items:center;gap:6px;">
        ${ICONS.watermark} <span>Background Watermark</span>
      </h3>
      <p style="margin:0 0 12px;font-size:10.5px;color:var(--mu);line-height:1.4;">
        Automatically placed dead-center in the sheet background behind tables and text.
      </p>

      <!-- Watermark Toggle -->
      <label style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;background:rgba(0,0,0,0.08);border:1.5px solid rgba(0,0,0,0.35);border-radius:8px;cursor:pointer;margin-bottom:12px;">
        <div>
          <div style="font-size:12px;font-weight:700;color:var(--tx);">Enable Background Watermark</div>
          <div style="font-size:10px;color:var(--mu);margin-top:1px;">Dead-center in sheet background</div>
        </div>
        <input type="checkbox" id="beta-wm-toggle" ${wmEl ? 'checked' : ''} style="width:18px;height:18px;cursor:pointer;accent-color:#000000;" />
      </label>

      <!-- Active Watermark Image Card -->
      <div style="border:1px solid var(--bd);border-radius:8px;padding:12px;background:var(--ui);margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <span style="font-size:11px;font-weight:800;color:var(--tx);">Watermark Image</span>
          <span style="font-size:10px;background:rgba(0,0,0,0.15);color:#e2e8f0;padding:2px 7px;border-radius:4px;font-weight:800;border:1px solid rgba(0,0,0,0.3);">CENTERED</span>
        </div>

        <!-- Preview Thumbnail Card -->
        <div style="display:flex;gap:10px;align-items:center;margin-bottom:10px;background:var(--bg);border:1px solid var(--bd);border-radius:8px;padding:8px;">
          <div style="width:64px;height:64px;border-radius:6px;background:#ffffff;border:1px solid var(--bd);display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
            <img id="beta-wm-preview-img" src="${activeWatermarkSrc}" alt="Watermark" style="max-width:90%;max-height:90%;object-fit:contain;${wmGrayscale ? 'filter:grayscale(100%);' : ''}" />
          </div>
          <div style="flex:1;min-width:0;">
            <div style="font-size:11px;font-weight:800;color:var(--tx);text-overflow:ellipsis;overflow:hidden;white-space:nowrap;">
              ${isCustomUpload ? 'Custom Watermark' : 'Nintavur Chess Union Logo'}
            </div>
            <div style="font-size:10px;color:var(--mu);margin-top:2px;">
              Size: <b id="beta-wm-lbl-size">${wmSize}px</b> · Faint: <b id="beta-wm-lbl-op">${wmOpacity}%</b>
            </div>
            <div style="font-size:10px;color:#a78bfa;font-weight:700;margin-top:2px;">
              Done Auto-centered · Background
            </div>
          </div>
        </div>

        <!-- Action Buttons -->
        <input type="file" id="beta-wm-file-input" accept="image/*" style="display:none;" />
        <div style="display:flex;flex-direction:column;gap:6px;">
          <button id="beta-btn-upload-wm" class="pb" style="margin:0;justify-content:center;font-size:11px;font-weight:700;padding:8px;background:var(--ac);color:#fff;border-radius:6px;display:flex;align-items:center;gap:6px;text-align:center;">
            ${ICONS.uploads} <span>Upload Custom Watermark</span>
          </button>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            <button id="beta-btn-wm-default" class="pb" style="margin:0;justify-content:center;font-size:10.5px;font-weight:700;padding:6px;color:var(--tx);border-color:var(--bd);background:var(--bg);text-align:center;display:flex;align-items:center;gap:4px;" title="Reset to Nintavur Chess Union Logo">
              ${ICONS.rotateCcw} <span>Academy Logo</span>
            </button>
            <button id="beta-btn-wm-recenter" class="pb" style="margin:0;justify-content:center;font-size:10.5px;font-weight:700;padding:6px;color:var(--tx);border-color:var(--bd);background:var(--bg);text-align:center;display:flex;align-items:center;gap:4px;" title="Align dead-center">
              ${ICONS.center} <span>Re-Center</span>
            </button>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            <button id="beta-btn-wm-bringfront" class="pb" style="margin:0;justify-content:center;font-size:10.5px;font-weight:700;padding:6px;color:#000000;border-color:rgba(0,0,0,0.4);background:rgba(0,0,0,0.08);text-align:center;display:flex;align-items:center;gap:4px;" title="Make watermark visible on top of tables and content">
              ${ICONS.up} <span>Top Layer (Front)</span>
            </button>
            <button id="beta-btn-wm-sendback" class="pb" style="margin:0;justify-content:center;font-size:10.5px;font-weight:700;padding:6px;color:var(--mu);border-color:var(--bd);text-align:center;display:flex;align-items:center;gap:4px;" title="Send watermark to bottom layer">
              ${ICONS.down} <span>Back Layer</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Faint Grayscale Toggle -->
      <label style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:var(--ui);border:1px solid var(--bd);border-radius:8px;cursor:pointer;margin-bottom:10px;">
        <span style="font-size:11px;font-weight:700;color:var(--tx);">Faint Grayscale (Monochrome)</span>
        <input type="checkbox" id="beta-wm-gray" ${wmGrayscale ? 'checked' : ''} style="cursor:pointer;accent-color:var(--ac);" />
      </label>

      <!-- Watermark Opacity Slider -->
      <div style="border:1px solid var(--bd);border-radius:8px;padding:10px 12px;background:var(--ui);margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:var(--tx);margin-bottom:4px;">
          <span>Faint Opacity</span>
          <b id="beta-val-wm-op" style="color:var(--ac);">${wmOpacity}%</b>
        </div>
        <input type="range" id="beta-range-wm-op" min="0.02" max="0.35" step="0.01" value="${(wmOpacity / 100).toFixed(2)}" style="width:100%;cursor:pointer;" />
        <div style="font-size:9.5px;color:var(--mu);margin-top:3px;">Recommended: 6% - 10% for crisp legible printing</div>
      </div>

      <!-- Watermark Size Slider -->
      <div style="border:1px solid var(--bd);border-radius:8px;padding:10px 12px;background:var(--ui);margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:var(--tx);margin-bottom:4px;">
          <span>Watermark Size</span>
          <b id="beta-val-wm-size" style="color:var(--ac);">${wmSize}px</b>
        </div>
        <input type="range" id="beta-range-wm-size" min="150" max="650" step="10" value="${wmSize}" style="width:100%;cursor:pointer;" />
      </div>

      <!-- Slanted Angle Slider -->
      <div style="border:1px solid var(--bd);border-radius:8px;padding:10px 12px;background:var(--ui);margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:var(--tx);margin-bottom:4px;">
          <span>Slanted Angle</span>
          <b id="beta-val-wm-rot" style="color:var(--ac);">${wmRot}°</b>
        </div>
        <input type="range" id="beta-range-wm-rot" min="-60" max="60" step="1" value="${wmRot}" style="width:100%;cursor:pointer;" />
        <div style="display:flex;gap:5px;margin-top:8px;">
          <button id="beta-btn-wm-angle-0" class="pb" style="flex:1;margin:0;padding:4px;font-size:10px;text-align:center;font-weight:700;">0° Flat</button>
          <button id="beta-btn-wm-angle-10" class="pb" style="flex:1;margin:0;padding:4px;font-size:10px;text-align:center;font-weight:700;">-10° Gentle</button>
          <button id="beta-btn-wm-angle-20" class="pb" style="flex:1;margin:0;padding:4px;font-size:10px;text-align:center;font-weight:700;">-20° Slanted</button>
        </div>
      </div>
    `;

    // Event listeners
    const toggle = $('beta-wm-toggle');
    if (toggle) {
      toggle.onchange = (ev) => {
        const isChecked = ev.target.checked;
        let wm = findWatermarkElement();
        if (isChecked) {
          if (!wm) {
            const dim = PAPER_DIMENSIONS[currentPaperSize] || { w: 794, h: 1123 };
            const w = 420;
            const h = 420;
          const activeSrc = (!store?.settings?.watermarkUrl || /(watermark\.jpeg|pro_knights_logo\.jpg)/i.test(store.settings.watermarkUrl))
            ? '/assets/nintavur_chess_union_logo.png'
            : store.settings.watermarkUrl;
            wm = mk('img', {
              id: uid++,
              isWatermark: true,
              src: activeSrc,
              x: Math.round((dim.w - w) / 2),
              y: Math.round((dim.h - h) / 2),
              w,
              h,
              op: 0.08,
              rot: -10,
              grayscale: 1
            });
            els.push(wm);
          }
          sel = new Set([wm.id]);
          toast('Watermark enabled on top layer overlay!');
        } else {
          els = els.filter((e) => !e.isWatermark && e.id !== 'inv-watermark' && !(e.type === 'img' && e.src && (e.src.includes('watermark') || (store?.settings?.watermarkUrl && e.src === store.settings.watermarkUrl))));
          sel.clear();
          toast('Watermark removed');
        }
        snap();
        render();
        renderWatermarkPanel();
      };
    }

    const fileInput = $('beta-wm-file-input');
    const uploadBtn = $('beta-btn-upload-wm');
    if (uploadBtn && fileInput) {
      uploadBtn.onclick = () => fileInput.click();
      fileInput.onchange = async (ev) => {
        const file = ev.target.files?.[0];
        if (!file) return;
        toast('Compressing watermark image...');
        const dataUrl = await compressImageFile(file, 900, 900, 0.82);
        if (!dataUrl) {
          toast('Failed to process watermark image');
          return;
        }
        let wm = findWatermarkElement();
        const dim = PAPER_DIMENSIONS[currentPaperSize] || { w: 794, h: 1123 };
        if (!wm) {
          wm = mk('img', {
            id: uid++,
            isWatermark: true,
            src: dataUrl,
            x: Math.round((dim.w - 420) / 2),
            y: Math.round((dim.h - 420) / 2),
            w: 420,
            h: 420,
            op: 0.08,
            rot: -10,
            grayscale: 1
          });
          els.push(wm);
        } else {
          wm.src = dataUrl;
          wm.isWatermark = true;
        }
        if (!store.settings) store.settings = {};
        store.settings.watermarkUrl = dataUrl;
        if (!store.settings.invoiceCustomizer) store.settings.invoiceCustomizer = {};
        store.settings.invoiceCustomizer.watermarkUrl = dataUrl;
        store.settings.invoiceCustomizer.showWatermark = true;
        if (typeof store.persist === 'function') {
          store.persist(false, 'Update watermark image', true);
        }
        sel = new Set([wm.id]);
        snap();
        render();
        renderWatermarkPanel();
        toast('Custom watermark applied and centered!');
      };
    }

    const resetBtn = $('beta-btn-wm-default');
    if (resetBtn) {
      resetBtn.onclick = () => {
        let wm = findWatermarkElement();
        const dim = PAPER_DIMENSIONS[currentPaperSize] || { w: 794, h: 1123 };
        if (!wm) {
          wm = mk('img', {
            id: uid++,
            isWatermark: true,
            src: '/assets/nintavur_chess_union_logo.png',
            x: Math.round((dim.w - 420) / 2),
            y: Math.round((dim.h - 420) / 2),
            w: 420,
            h: 420,
            op: 0.08,
            rot: -10,
            grayscale: 1
          });
          els.push(wm);
        } else {
          wm.src = '/assets/nintavur_chess_union_logo.png';
          wm.isWatermark = true;
        }
        if (store?.settings) {
          store.settings.watermarkUrl = '/assets/nintavur_chess_union_logo.png';
          if (!store.settings.invoiceCustomizer) store.settings.invoiceCustomizer = {};
          store.settings.invoiceCustomizer.watermarkUrl = '/assets/nintavur_chess_union_logo.png';
          store.settings.invoiceCustomizer.showWatermark = true;
          if (typeof store.persist === 'function') store.persist(false);
        }
        sel = new Set([wm.id]);
        snap();
        render();
        renderWatermarkPanel();
        toast('Reset to Nintavur Chess Union Logo');
      };
    }

    const recenterBtn = $('beta-btn-wm-recenter');
    if (recenterBtn) {
      recenterBtn.onclick = () => {
        const wm = findWatermarkElement();
        if (!wm) return toast('Enable watermark first');
        const dim = PAPER_DIMENSIONS[currentPaperSize] || { w: 794, h: 1123 };
        wm.x = Math.round((dim.w - wm.w) / 2);
        wm.y = Math.round((dim.h - wm.h) / 2);
        snap();
        render();
        toast('Watermark centered!');
      };
    }

    const bringFrontBtn = $('beta-btn-wm-bringfront');
    if (bringFrontBtn) {
      bringFrontBtn.onclick = () => {
        const wm = findWatermarkElement();
        if (!wm) return toast('Enable watermark first');
        wm.isWatermark = true;
        els = els.filter((e) => e.id !== wm.id);
        els.push(wm);
        snap();
        render();
        toast('Watermark moved to Top Layer (Front of everything)!');
      };
    }

    const sendBackBtn = $('beta-btn-wm-sendback');
    if (sendBackBtn) {
      sendBackBtn.onclick = () => {
        const wm = findWatermarkElement();
        if (!wm) return toast('Enable watermark first');
        els = els.filter((e) => e.id !== wm.id);
        els.unshift(wm);
        snap();
        render();
        toast('Watermark moved to bottom background layer');
      };
    }

    const grayCheck = $('beta-wm-gray');
    if (grayCheck) {
      grayCheck.onchange = (ev) => {
        const wm = findWatermarkElement();
        if (!wm) return;
        wm.grayscale = ev.target.checked;
        snap();
        render();
        const prevImg = $('beta-wm-preview-img');
        if (prevImg) prevImg.style.filter = wm.grayscale ? 'grayscale(100%)' : 'none';
      };
    }

    const opSlider = $('beta-range-wm-op');
    if (opSlider) {
      opSlider.oninput = (ev) => {
        const wm = findWatermarkElement();
        if (!wm) return;
        const v = parseFloat(ev.target.value);
        wm.op = v;
        const valEl = $('beta-val-wm-op');
        if (valEl) valEl.textContent = `${Math.round(v * 100)}%`;
        const lblEl = $('beta-wm-lbl-op');
        if (lblEl) lblEl.textContent = `${Math.round(v * 100)}%`;
        const node = page.querySelector('[data-id="' + wm.id + '"]');
        if (node) node.style.opacity = v;
        clearTimeout(T);
        T = setTimeout(snap, 300);
      };
    }

    const sizeSlider = $('beta-range-wm-size');
    if (sizeSlider) {
      sizeSlider.oninput = (ev) => {
        const wm = findWatermarkElement();
        if (!wm) return;
        const newSize = parseInt(ev.target.value, 10);
        const dim = PAPER_DIMENSIONS[currentPaperSize] || { w: 794, h: 1123 };
        wm.w = newSize;
        wm.h = newSize;
        wm.x = Math.round((dim.w - newSize) / 2);
        wm.y = Math.round((dim.h - newSize) / 2);
        const valEl = $('beta-val-wm-size');
        if (valEl) valEl.textContent = `${newSize}px`;
        const lblEl = $('beta-wm-lbl-size');
        if (lblEl) lblEl.textContent = `${newSize}px`;
        render();
        clearTimeout(T);
        T = setTimeout(snap, 300);
      };
    }

    const setWmAngle = (deg) => {
      const wm = findWatermarkElement();
      if (!wm) return;
      wm.rot = deg;
      const rangeEl = $('beta-range-wm-rot');
      if (rangeEl) rangeEl.value = deg;
      const valEl = $('beta-val-wm-rot');
      if (valEl) valEl.textContent = `${deg}°`;
      const node = page.querySelector('[data-id="' + wm.id + '"]');
      if (node) node.style.transform = `rotate(${deg}deg)`;
      clearTimeout(T);
      T = setTimeout(snap, 300);
    };

    const rotSlider = $('beta-range-wm-rot');
    if (rotSlider) rotSlider.oninput = (ev) => setWmAngle(parseInt(ev.target.value, 10));

    const angle0 = $('beta-btn-wm-angle-0');
    if (angle0) angle0.onclick = () => setWmAngle(0);
    const angle10 = $('beta-btn-wm-angle-10');
    if (angle10) angle10.onclick = () => setWmAngle(-10);
    const angle20 = $('beta-btn-wm-angle-20');
    if (angle20) angle20.onclick = () => setWmAngle(-20);
  }

  // ==========================================================================
  // FOOTER BANNER CONTROLS
  // ==========================================================================
  function findFooterElement() {
    return els.find((e) => e.isFooter || e.id === 'inv-footer' || (e.type === 'img' && (
      (e.src && (
        e.src.includes('invoice_footer') ||
        e.src.includes('footer') ||
        (store?.settings?.footerUrl && e.src === store.settings.footerUrl) ||
        (store?.settings?.invoiceFooterUrl && e.src === store.settings.invoiceFooterUrl)
      )) ||
      (e.y >= 920 && e.w >= 500)
    )));
  }

  function renderFooterPanel() {
    const p = $('panel');
    if (!p || AP !== 'ft') return;

    const ftEl = findFooterElement();
    const rawFtSrc = ftEl ? ftEl.src : (store?.settings?.footerUrl || store?.settings?.invoiceFooterUrl || '');
    const activeFooterSrc = (!rawFtSrc || /invoice_footer\.png/i.test(rawFtSrc)) ? '' : rawFtSrc;
    const isCustomUpload = activeFooterSrc && activeFooterSrc.startsWith('data:');
    const dim = PAPER_DIMENSIONS[currentPaperSize] || { w: 794, h: 1123 };
    const ftWidth = ftEl ? ftEl.w : dim.w;
    const ftHeight = ftEl ? ftEl.h : 63;
    const ftY = ftEl ? ftEl.y : (dim.h - 63);
    const ftX = ftEl ? ftEl.x : 0;
    const ftOpacity = ftEl ? Math.round((ftEl.op !== undefined ? ftEl.op : 1) * 100) : 100;

    p.innerHTML = `
      <h3 style="margin-bottom:8px;font-size:13px;font-weight:700;color:var(--tx);display:flex;align-items:center;gap:6px;">
        ${ICONS.footer} <span>Invoice Footer Banner</span>
      </h3>
      <p style="margin:0 0 12px;font-size:10.5px;color:var(--mu);line-height:1.4;">
        Official branded footer banner spanning left-to-right beneath the "Thank you for your business" note.
      </p>

      <!-- Footer Toggle -->
      <label style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;background:rgba(0,0,0,0.08);border:1.5px solid rgba(0,0,0,0.35);border-radius:8px;cursor:pointer;margin-bottom:12px;">
        <div>
          <div style="font-size:12px;font-weight:700;color:var(--tx);">Enable Footer Banner</div>
          <div style="font-size:10px;color:var(--mu);margin-top:1px;">Spans bottom width of document</div>
        </div>
        <input type="checkbox" id="beta-ft-toggle" ${ftEl ? 'checked' : ''} style="width:18px;height:18px;cursor:pointer;accent-color:#000000;" />
      </label>

      <!-- Active Footer Image Card -->
      <div style="border:1px solid var(--bd);border-radius:8px;padding:12px;background:var(--ui);margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <span style="font-size:11px;font-weight:800;color:var(--tx);">Footer Banner Strip</span>
          <span style="font-size:10px;background:rgba(16,185,129,0.15);color:#10b981;padding:2px 7px;border-radius:4px;font-weight:800;border:1px solid rgba(16,185,129,0.3);">OFFICIAL</span>
        </div>

        <!-- Banner Preview Strip -->
        <div style="margin-bottom:10px;background:#ffffff;border:1px solid var(--bd);border-radius:8px;padding:6px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
          <div style="width:100%;height:38px;display:flex;align-items:center;justify-content:center;background:#f8fafc;border-radius:4px;overflow:hidden;">
            ${activeFooterSrc
              ? `<img id="beta-ft-preview-img" src="${activeFooterSrc}" alt="Footer Banner" style="width:100%;height:100%;object-fit:cover;" />`
              : `<span style="font-size:10.5px;color:#64748b;font-weight:600;">No custom footer banner uploaded</span>`}
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;font-size:10px;color:var(--mu);">
            <span style="font-weight:700;color:var(--tx);">${isCustomUpload ? 'Custom Upload' : (activeFooterSrc ? 'Custom Banner' : 'None')}</span>
            <span><b id="beta-ft-lbl-w">${ftWidth}px</b> × <b id="beta-ft-lbl-h">${ftHeight}px</b></span>
          </div>
        </div>

        <!-- Action Buttons -->
        <input type="file" id="beta-ft-file-input" accept="image/*" style="display:none;" />
        <div style="display:flex;flex-direction:column;gap:6px;">
          <button id="beta-btn-upload-ft" class="pb" style="margin:0;justify-content:center;font-size:11px;font-weight:700;padding:8px;background:var(--ac);color:#fff;border-radius:6px;display:flex;align-items:center;gap:6px;text-align:center;">
            ${ICONS.uploads} <span>Upload Custom Banner</span>
          </button>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            <button id="beta-btn-ft-default" class="pb" style="margin:0;justify-content:center;font-size:10.5px;font-weight:700;padding:6px;color:#ef4444;border-color:rgba(239,68,68,0.35);background:var(--bg);text-align:center;display:flex;align-items:center;gap:4px;" title="Remove footer banner from canvas">
              ${ICONS.trash} <span>Remove Banner</span>
            </button>
            <button id="beta-btn-ft-snap-bottom" class="pb" style="margin:0;justify-content:center;font-size:10.5px;font-weight:700;padding:6px;color:var(--tx);border-color:var(--bd);background:var(--bg);text-align:center;display:flex;align-items:center;gap:4px;" title="Snap full-width to sheet bottom">
              ${ICONS.alignVBottom} <span>Snap to Bottom</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Width Slider (Left to Right) -->
      <div style="border:1px solid var(--bd);border-radius:8px;padding:10px 12px;background:var(--ui);margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:var(--tx);margin-bottom:4px;">
          <span>Width (Left to Right)</span>
          <b id="beta-val-ft-w" style="color:var(--ac);">${ftWidth}px</b>
        </div>
        <input type="range" id="beta-range-ft-w" min="200" max="${dim.w}" step="2" value="${ftWidth}" style="width:100%;cursor:pointer;" />
        <div style="display:flex;gap:5px;margin-top:8px;">
          <button id="beta-btn-ft-w-full" class="pb" style="flex:1;margin:0;padding:4px;font-size:10px;text-align:center;font-weight:700;">Full Width (${dim.w}px)</button>
          <button id="beta-btn-ft-w-margin" class="pb" style="flex:1;margin:0;padding:4px;font-size:10px;text-align:center;font-weight:700;">Margin (${dim.w - 70}px)</button>
        </div>
      </div>

      <!-- Height Slider (Up to Down) -->
      <div style="border:1px solid var(--bd);border-radius:8px;padding:10px 12px;background:var(--ui);margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:var(--tx);margin-bottom:4px;">
          <span>Height (Thickness)</span>
          <b id="beta-val-ft-h" style="color:var(--ac);">${ftHeight}px</b>
        </div>
        <input type="range" id="beta-range-ft-h" min="20" max="150" step="2" value="${ftHeight}" style="width:100%;cursor:pointer;" />
        <div style="display:flex;gap:5px;margin-top:8px;">
          <button id="beta-btn-ft-h-slim" class="pb" style="flex:1;margin:0;padding:4px;font-size:10px;text-align:center;font-weight:700;">Slim (40px)</button>
          <button id="beta-btn-ft-h-std" class="pb" style="flex:1;margin:0;padding:4px;font-size:10px;text-align:center;font-weight:700;">Standard (63px)</button>
          <button id="beta-btn-ft-h-thick" class="pb" style="flex:1;margin:0;padding:4px;font-size:10px;text-align:center;font-weight:700;">Thick (90px)</button>
        </div>
      </div>

      <!-- Vertical Position Slider (Y Offset) -->
      <div style="border:1px solid var(--bd);border-radius:8px;padding:10px 12px;background:var(--ui);margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:var(--tx);margin-bottom:4px;">
          <span>Vertical Position (Y)</span>
          <b id="beta-val-ft-y" style="color:var(--ac);">${ftY}px</b>
        </div>
        <input type="range" id="beta-range-ft-y" min="${Math.max(0, dim.h - 300)}" max="${dim.h}" step="2" value="${ftY}" style="width:100%;cursor:pointer;" />
        <div style="font-size:9.5px;color:var(--mu);margin-top:3px;">Under "Thank you for your business" note</div>
      </div>

      <!-- Horizontal Position Slider (X Offset) -->
      <div style="border:1px solid var(--bd);border-radius:8px;padding:10px 12px;background:var(--ui);margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:var(--tx);margin-bottom:4px;">
          <span>Horizontal Align (X)</span>
          <b id="beta-val-ft-x" style="color:var(--ac);">${ftX}px</b>
        </div>
        <input type="range" id="beta-range-ft-x" min="-40" max="60" step="1" value="${ftX}" style="width:100%;cursor:pointer;" />
      </div>

      <!-- Opacity Slider -->
      <div style="border:1px solid var(--bd);border-radius:8px;padding:10px 12px;background:var(--ui);margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:var(--tx);margin-bottom:4px;">
          <span>Banner Opacity</span>
          <b id="beta-val-ft-op" style="color:var(--ac);">${ftOpacity}%</b>
        </div>
        <input type="range" id="beta-range-ft-op" min="0.2" max="1" step="0.05" value="${(ftOpacity / 100).toFixed(2)}" style="width:100%;cursor:pointer;" />
      </div>
    `;

    // Event listeners for Footer controls
    const toggle = $('beta-ft-toggle');
    if (toggle) {
      toggle.onchange = (ev) => {
        const isChecked = ev.target.checked;
        let ft = findFooterElement();
        if (isChecked) {
          if (!ft) {
            const d = PAPER_DIMENSIONS[currentPaperSize] || { w: 794, h: 1123 };
            const activeSrc = store?.settings?.footerUrl || store?.settings?.invoiceFooterUrl || '/assets/invoice_footer.png';
            ft = mk('img', {
              id: uid++,
              isFooter: true,
              src: activeSrc,
              x: 0,
              y: d.h - 63,
              w: d.w,
              h: 63,
              op: 1
            });
            els.push(ft);
          }
          sel = new Set([ft.id]);
          toast('Footer banner enabled across sheet bottom!');
        } else {
          els = els.filter((e) => !e.isFooter && e.id !== 'inv-footer' && !(e.type === 'img' && e.src && (
            e.src.includes('invoice_footer') ||
            e.src.includes('footer') ||
            (store?.settings?.footerUrl && e.src === store.settings.footerUrl) ||
            (store?.settings?.invoiceFooterUrl && e.src === store.settings.invoiceFooterUrl)
          )));
          sel.clear();
          toast('Footer banner removed');
        }
        snap();
        render();
        renderFooterPanel();
      };
    }

    const fileInput = $('beta-ft-file-input');
    const uploadBtn = $('beta-btn-upload-ft');
    if (uploadBtn && fileInput) {
      uploadBtn.onclick = () => {
        fileInput.value = '';
        fileInput.click();
      };
      fileInput.onchange = async (ev) => {
        const file = ev.target.files?.[0];
        if (!file) return;
        toast('Compressing & optimizing footer banner...');
        // Compress to optimal banner dimensions (max 1200x160) and guarantee strictly under 75KB
        const dataUrl = await compressImageFile(file, 1200, 160, 0.85, 75 * 1024);
        if (!dataUrl) {
          toast('Failed to process footer image');
          return;
        }
        let ft = findFooterElement();
        const d = PAPER_DIMENSIONS[currentPaperSize] || { w: 794, h: 1123 };
        if (!ft) {
          ft = mk('img', {
            id: uid++,
            isFooter: true,
            src: dataUrl,
            x: 0,
            y: d.h - 63,
            w: d.w,
            h: 63,
            op: 1
          });
          els.push(ft);
        } else {
          ft.src = dataUrl;
          ft.isFooter = true;
          if (!ft.w || ft.w < 400) ft.w = d.w;
          if (!ft.h) ft.h = 63;
        }
        if (!store.settings) store.settings = {};
        store.settings.footerUrl = dataUrl;
        store.settings.invoiceFooterUrl = dataUrl;
        if (!store.settings.invoiceCustomizer) store.settings.invoiceCustomizer = {};
        store.settings.invoiceCustomizer.footerUrl = dataUrl;
        store.settings.invoiceCustomizer.showFooter = true;
        if (typeof store.persist === 'function') {
          store.persist(false, 'Update footer banner', true);
        }
        sel = new Set([ft.id]);
        snap();
        render();
        renderFooterPanel();
        const kbSize = Math.round(dataUrl.length / 1024);
        toast(`Custom footer banner uploaded & optimized (${kbSize} KB)!`);
      };
    }

    const defaultBtn = $('beta-btn-ft-default');
    if (defaultBtn) {
      defaultBtn.onclick = () => {
        els = els.filter(e => !e.isFooter);
        if (store?.settings) {
          store.settings.footerUrl = '';
          store.settings.invoiceFooterUrl = '';
          if (store.settings.invoiceCustomizer) {
            store.settings.invoiceCustomizer.footerUrl = '';
            store.settings.invoiceCustomizer.showFooter = false;
          }
          if (typeof store.persist === 'function') store.persist(false);
        }
        sel = new Set();
        snap();
        render();
        renderFooterPanel();
        toast('Footer banner removed');
      };
    }

    const snapBottomBtn = $('beta-btn-ft-snap-bottom');
    if (snapBottomBtn) {
      snapBottomBtn.onclick = () => {
        const ft = findFooterElement();
        if (!ft) return toast('Enable footer banner first');
        const d = PAPER_DIMENSIONS[currentPaperSize] || { w: 794, h: 1123 };
        ft.x = 0;
        ft.w = d.w;
        ft.h = 63;
        ft.y = d.h - 63;
        snap();
        render();
        renderFooterPanel();
        toast('Footer snapped full-width to sheet bottom!');
      };
    }

    // Width slider & presets
    const wSlider = $('beta-range-ft-w');
    const setFtW = (val) => {
      const ft = findFooterElement();
      if (!ft) return;
      ft.w = val;
      const valEl = $('beta-val-ft-w');
      if (valEl) valEl.textContent = `${val}px`;
      const lblEl = $('beta-ft-lbl-w');
      if (lblEl) lblEl.textContent = `${val}px`;
      if (wSlider) wSlider.value = val;
      render();
      clearTimeout(T);
      T = setTimeout(snap, 300);
    };
    if (wSlider) wSlider.oninput = (ev) => setFtW(parseInt(ev.target.value, 10));
    const btnWFull = $('beta-btn-ft-w-full');
    if (btnWFull) btnWFull.onclick = () => setFtW(dim.w);
    const btnWMargin = $('beta-btn-ft-w-margin');
    if (btnWMargin) btnWMargin.onclick = () => {
      const ft = findFooterElement();
      if (ft) {
        ft.x = 35;
        const xSlider = $('beta-range-ft-x');
        if (xSlider) xSlider.value = 35;
        const xVal = $('beta-val-ft-x');
        if (xVal) xVal.textContent = '35px';
      }
      setFtW(dim.w - 70);
    };

    // Height slider & presets
    const hSlider = $('beta-range-ft-h');
    const setFtH = (val) => {
      const ft = findFooterElement();
      if (!ft) return;
      ft.h = val;
      ft.y = dim.h - val;
      const valEl = $('beta-val-ft-h');
      if (valEl) valEl.textContent = `${val}px`;
      const lblEl = $('beta-ft-lbl-h');
      if (lblEl) lblEl.textContent = `${val}px`;
      if (hSlider) hSlider.value = val;
      const ySlider = $('beta-range-ft-y');
      if (ySlider) ySlider.value = ft.y;
      const yVal = $('beta-val-ft-y');
      if (yVal) yVal.textContent = `${ft.y}px`;
      render();
      clearTimeout(T);
      T = setTimeout(snap, 300);
    };
    if (hSlider) hSlider.oninput = (ev) => setFtH(parseInt(ev.target.value, 10));
    const btnHSlim = $('beta-btn-ft-h-slim');
    if (btnHSlim) btnHSlim.onclick = () => setFtH(40);
    const btnHStd = $('beta-btn-ft-h-std');
    if (btnHStd) btnHStd.onclick = () => setFtH(63);
    const btnHThick = $('beta-btn-ft-h-thick');
    if (btnHThick) btnHThick.onclick = () => setFtH(90);

    // Y slider
    const ySlider = $('beta-range-ft-y');
    if (ySlider) {
      ySlider.oninput = (ev) => {
        const ft = findFooterElement();
        if (!ft) return;
        const val = parseInt(ev.target.value, 10);
        ft.y = val;
        const valEl = $('beta-val-ft-y');
        if (valEl) valEl.textContent = `${val}px`;
        render();
        clearTimeout(T);
        T = setTimeout(snap, 300);
      };
    }

    // X slider
    const xSlider = $('beta-range-ft-x');
    if (xSlider) {
      xSlider.oninput = (ev) => {
        const ft = findFooterElement();
        if (!ft) return;
        const val = parseInt(ev.target.value, 10);
        ft.x = val;
        const valEl = $('beta-val-ft-x');
        if (valEl) valEl.textContent = `${val}px`;
        render();
        clearTimeout(T);
        T = setTimeout(snap, 300);
      };
    }

    // Opacity slider
    const opSlider = $('beta-range-ft-op');
    if (opSlider) {
      opSlider.oninput = (ev) => {
        const ft = findFooterElement();
        if (!ft) return;
        const val = parseFloat(ev.target.value);
        ft.op = val;
        const valEl = $('beta-val-ft-op');
        if (valEl) valEl.textContent = `${Math.round(val * 100)}%`;
        const node = page.querySelector('[data-id="' + ft.id + '"]');
        if (node) node.style.opacity = val;
        clearTimeout(T);
        T = setTimeout(snap, 300);
      };
    }
  }

  // ==========================================================================
  // DOCUMENT & SHEET SETTINGS CONTROLS
  // ==========================================================================
  function renderDocSettingsPanel() {
    const p = $('panel');
    if (!p || AP !== 'doc') return;
    const curPaper = currentPaperSize || 'a4_portrait';
    const curTblFont = parseInt(store?.settings?.invoiceCustomizer?.tableFontSize || '10', 10);
    const curRows = parseInt(store?.settings?.invoiceCustomizer?.rowsPerPage || '15', 10);
    const curHdrBg = store?.settings?.invoiceCustomizer?.tableHeaderBg || '#2f5597';
    const curAccent = store?.settings?.invoiceCustomizer?.accentColor || '#1d68f0';

    p.innerHTML = `
      <h3 style="margin-bottom:8px;font-size:13px;font-weight:700;display:flex;align-items:center;gap:6px;">
        ${ICONS.settings} <span>Document Settings</span>
      </h3>
      <p style="margin:0 0 12px;font-size:10.5px;color:var(--mu);line-height:1.4;">
        Page layout, paper dimensions, table sizing, and color themes from official settings.
      </p>

      <!-- Paper Size -->
      <div style="border:1px solid var(--bd);border-radius:8px;padding:10px 12px;background:var(--ui);margin-bottom:12px;">
        <label style="display:flex;align-items:center;gap:5px;font-size:11px;font-weight:800;color:var(--tx);margin-bottom:6px;">
          ${ICONS.fileText} <span>Sheet Paper Size</span>
        </label>
        <select id="beta-doc-paper-size" style="width:100%;padding:6px 8px;border-radius:6px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font-size:11.5px;font-weight:700;cursor:pointer;">
          <option value="a4_portrait" ${curPaper === 'a4_portrait' ? 'selected' : ''}>A4 Portrait (794 × 1123 px)</option>
          <option value="a4_landscape" ${curPaper === 'a4_landscape' ? 'selected' : ''}>A4 Landscape (1123 × 794 px)</option>
          <option value="a5_portrait" ${curPaper === 'a5_portrait' ? 'selected' : ''}>A5 Portrait (559 × 794 px)</option>
          <option value="a5_landscape" ${curPaper === 'a5_landscape' ? 'selected' : ''}>A5 Landscape (794 × 559 px)</option>
          <option value="letter_portrait" ${curPaper === 'letter_portrait' ? 'selected' : ''}>Letter Portrait (816 × 1056 px)</option>
          <option value="pos_80mm" ${curPaper === 'pos_80mm' ? 'selected' : ''}>80mm Thermal POS (302 × 900 px)</option>
        </select>
        <div style="font-size:10px;color:var(--mu);margin-top:4px;">Adapts canvas dimensions & scaling dynamically</div>
      </div>

      <!-- Table Font & Static Rows -->
      <div style="border:1px solid var(--bd);border-radius:8px;padding:10px 12px;background:var(--ui);margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <span style="font-size:11px;font-weight:800;color:var(--tx);display:flex;align-items:center;gap:5px;">
            ${ICONS.chart} <span>Items Table Font Size</span>
          </span>
          <b id="beta-lbl-tbl-font" style="color:var(--ac);font-size:11px;font-family:monospace;">${curTblFont}px</b>
        </div>
        <input type="range" id="beta-range-tbl-font" min="8" max="20" step="1" value="${curTblFont}" style="width:100%;cursor:pointer;" />

        <div style="margin-top:10px;border-top:1px solid var(--bd);padding-top:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <span style="font-size:11px;font-weight:800;color:var(--tx);display:flex;align-items:center;gap:5px;">
              ${ICONS.table} <span>Rows Per Sheet (POS / Print)</span>
            </span>
            <div style="display:flex;align-items:center;gap:4px;">
              <button id="beta-btn-dec-rows" style="background:var(--bg);border:1px solid var(--bd);border-radius:4px;width:22px;height:22px;font-weight:900;cursor:pointer;">-</button>
              <b id="beta-lbl-rows" style="font-size:11.5px;font-family:monospace;color:var(--ac);min-width:24px;text-align:center;">${curRows}</b>
              <button id="beta-btn-inc-rows" style="background:var(--bg);border:1px solid var(--bd);border-radius:4px;width:22px;height:22px;font-weight:900;cursor:pointer;">+</button>
            </div>
          </div>
          <div style="display:flex;gap:4px;margin-top:4px;">
            <button class="beta-preset-row-btn pb" data-rows="10" style="flex:1;margin:0;padding:4px;font-size:10px;text-align:center;font-weight:700;justify-content:center;">10 Rows</button>
            <button class="beta-preset-row-btn pb" data-rows="15" style="flex:1;margin:0;padding:4px;font-size:10px;text-align:center;font-weight:700;justify-content:center;">15 Rows</button>
            <button class="beta-preset-row-btn pb" data-rows="20" style="flex:1;margin:0;padding:4px;font-size:10px;text-align:center;font-weight:700;justify-content:center;">20 Rows</button>
          </div>
        </div>
      </div>

      <!-- Color Themes -->
      <div style="border:1px solid var(--bd);border-radius:8px;padding:10px 12px;background:var(--ui);margin-bottom:12px;">
        <div style="font-size:11px;font-weight:800;color:var(--tx);margin-bottom:8px;display:flex;align-items:center;gap:5px;">
          ${ICONS.design} <span>Document Theme Colors</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span style="font-size:11px;font-weight:600;color:var(--tx);">Table Header Color:</span>
            <input type="color" id="beta-color-tbl-hdr" value="${curHdrBg}" style="width:28px;height:28px;border:none;border-radius:4px;cursor:pointer;background:none;" />
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span style="font-size:11px;font-weight:600;color:var(--tx);">Accent Color:</span>
            <input type="color" id="beta-color-accent" value="${curAccent}" style="width:28px;height:28px;border:none;border-radius:4px;cursor:pointer;background:none;" />
          </div>
        </div>
      </div>

      <!-- Save & Apply System Wide Card -->
      <div style="border:1.5px solid rgba(0,0,0,0.35);background:rgba(0,0,0,0.08);border-radius:8px;padding:12px;margin-top:6px;">
        <div style="font-size:11.5px;font-weight:700;color:var(--tx);margin-bottom:4px;display:flex;align-items:center;gap:6px;">
          ${ICONS.save} <span>Apply to System & POS</span>
        </div>
        <div style="font-size:10px;color:var(--mu);line-height:1.35;margin-bottom:10px;">
          Saves current design to cloud & applies it as the active template for all customer bills, print receipts, and quotations.
        </div>
        <button id="beta-btn-save-apply-panel" class="pb" style="margin:0;width:100%;text-align:center;background:#000000;color:#fff;font-weight:800;border:none;padding:8px 10px;border-radius:6px;box-shadow:0 2px 8px rgba(0,0,0,0.35);cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;">
          ${ICONS.save} <span>Save & Apply System-Wide</span>
        </button>
      </div>
    `;

    const paperSel = $('beta-doc-paper-size');
    if (paperSel) {
      paperSel.onchange = (e) => {
        applyPaperSize(e.target.value);
        if (!store.settings.invoiceCustomizer) store.settings.invoiceCustomizer = {};
        store.settings.invoiceCustomizer.paperSize = e.target.value;
        if (typeof store.persist === 'function') store.persist(false);
        toast(`Paper size set to ${e.target.options[e.target.selectedIndex].text}`);
      };
    }

    const tblRange = $('beta-range-tbl-font');
    if (tblRange) {
      tblRange.oninput = (e) => {
        const val = parseInt(e.target.value, 10);
        const lbl = $('beta-lbl-tbl-font');
        if (lbl) lbl.textContent = `${val}px`;
        if (!store.settings.invoiceCustomizer) store.settings.invoiceCustomizer = {};
        store.settings.invoiceCustomizer.tableFontSize = `${val}px`;
        els.forEach(el => {
          if (el.type === 'table') {
            el.size = val;
            if (el.html) {
              const tmp = document.createElement('div');
              tmp.innerHTML = el.html;
              tmp.querySelectorAll('th, td').forEach(cell => {
                cell.style.fontSize = `${val}px`;
              });
              el.html = tmp.innerHTML;
            }
          }
        });
        render();
        clearTimeout(T);
        T = setTimeout(snap, 300);
      };
    }

    const setRows = (newRows) => {
      const clamped = Math.max(5, Math.min(40, newRows));
      const lbl = $('beta-lbl-rows');
      if (lbl) lbl.textContent = clamped;
      if (!store.settings.invoiceCustomizer) store.settings.invoiceCustomizer = {};
      store.settings.invoiceCustomizer.rowsPerPage = clamped;

      els.forEach(el => {
        if (el.type === 'table' && el.html) {
          const tmp = document.createElement('div');
          tmp.innerHTML = el.html;
          const tbody = tmp.querySelector('tbody');
          if (tbody) {
            const trs = Array.from(tbody.querySelectorAll('tr'));
            if (trs.length < clamped) {
              const sampleTr = trs[0];
              const colCount = sampleTr ? sampleTr.children.length : 7;
              while (tbody.querySelectorAll('tr').length < clamped) {
                const newTr = document.createElement('tr');
                const currIdx = tbody.querySelectorAll('tr').length + 1;
                for (let c = 0; c < colCount; c++) {
                  const td = document.createElement('td');
                  td.style.cssText = sampleTr?.children[c]?.style?.cssText || 'border:1px solid #c9d3e6;padding:0 4px;height:23px;';
                  td.innerHTML = c === 0 ? String(currIdx) : '&nbsp;';
                  newTr.appendChild(td);
                }
                tbody.appendChild(newTr);
              }
            } else if (trs.length > clamped) {
              while (tbody.querySelectorAll('tr').length > clamped) {
                tbody.lastElementChild.remove();
              }
            }
            el.html = tmp.innerHTML;
          }
        }
      });
      render();
      clearTimeout(T);
      T = setTimeout(snap, 300);
      if (typeof store.persist === 'function') store.persist(false);
      toast(`Rows per sheet set to ${clamped}`);
    };

    const decRows = $('beta-btn-dec-rows');
    const incRows = $('beta-btn-inc-rows');
    if (decRows) decRows.onclick = () => setRows((parseInt(store?.settings?.invoiceCustomizer?.rowsPerPage || '15', 10)) - 1);
    if (incRows) incRows.onclick = () => setRows((parseInt(store?.settings?.invoiceCustomizer?.rowsPerPage || '15', 10)) + 1);

    p.querySelectorAll('.beta-preset-row-btn').forEach(btn => {
      btn.onclick = () => setRows(parseInt(btn.dataset.rows, 10));
    });

    const hdrCol = $('beta-color-tbl-hdr');
    if (hdrCol) {
      hdrCol.oninput = (e) => {
        const hex = e.target.value;
        if (!store.settings.invoiceCustomizer) store.settings.invoiceCustomizer = {};
        store.settings.invoiceCustomizer.tableHeaderBg = hex;
        els.forEach(el => {
          if (el.type === 'table') {
            const tmp = document.createElement('div');
            tmp.innerHTML = el.html;
            tmp.querySelectorAll('th').forEach(th => th.style.background = hex);
            el.html = tmp.innerHTML;
          }
        });
        render();
        clearTimeout(T);
        T = setTimeout(snap, 300);
      };
    }

    const accentCol = $('beta-color-accent');
    if (accentCol) {
      accentCol.oninput = (e) => {
        const hex = e.target.value;
        if (!store.settings.invoiceCustomizer) store.settings.invoiceCustomizer = {};
        store.settings.invoiceCustomizer.accentColor = hex;
        els.forEach(el => {
          if (el.type === 'rect' && (el.fill === '#93c5fd' || el.fill === '#2563eb' || el.fill === '#3b82f6' || el.g === 'tts')) {
            el.fill = hex;
          }
        });
        render();
        clearTimeout(T);
        T = setTimeout(snap, 300);
        toast('Accent color updated');
      };
    }

    const savePanelBtn = $('beta-btn-save-apply-panel');
    if (savePanelBtn) {
      savePanelBtn.onclick = saveAndApplyToSystem;
    }
  }

  // ==========================================================================
  // LAYERS PANEL CONTROLS
  // ==========================================================================
  function renderLayersPanel() {
    const p = $('panel');
    if (!p || AP !== 'lyr') return;
    p.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
        <h3 style="margin:0;font-size:13px;font-weight:700;display:flex;align-items:center;gap:6px;">
          ${ICONS.layers} <span>Canvas Layers</span>
        </h3>
        <span style="font-size:10.5px;color:var(--mu);font-weight:700;">${els.length} elements</span>
      </div>
      <p style="margin:0 0 10px;font-size:10.5px;color:var(--mu);line-height:1.35;">
        Manage z-index stacking order and layer visibility. Top of list = front layer.
      </p>
      ${els.length === 0 ? `
        <div style="text-align:center;padding:24px 12px;color:var(--mu);font-size:11px;">
          No elements on canvas yet.
        </div>
      ` : `
        <div style="display:flex;flex-direction:column;gap:5px;max-height:450px;overflow-y:auto;padding-right:2px;">
          ${els.slice().reverse().map((el, revIdx) => {
            const actualIdx = els.length - 1 - revIdx;
            const isSel = sel.has(el.id);
            let icon = ICONS.elements;
            let label = el.type;
            if (el.isWatermark || (el.src && el.src.includes('watermark'))) { icon = ICONS.watermark; label = 'Watermark'; }
            else if (el.type === 'text') { icon = ICONS.text; label = el.text ? el.text.slice(0, 18) : 'Text Box'; }
            else if (el.type === 'table') { icon = ICONS.table; label = 'Item Table'; }
            else if (el.type === 'img') { icon = ICONS.image; label = 'Image Asset'; }
            else { icon = ICONS.elements; label = el.type === 'round' ? 'Rounded Card' : (el.type === 'circle' ? 'Circle' : 'Shape / Graphic'); }

            return `
              <div class="layer-item-row" data-id="${el.id}" style="display:flex;align-items:center;justify-content:space-between;padding:6px 8px;border:1.5px solid ${isSel ? 'var(--ac)' : 'var(--bd)'};background:${isSel ? 'rgba(0,0,0,0.08)' : 'var(--ui)'};border-radius:6px;cursor:pointer;transition:0.1s;">
                <div style="display:flex;align-items:center;gap:6px;flex:1;min-width:0;overflow:hidden;">
                  <span style="display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">${icon}</span>
                  <span style="font-size:11px;font-weight:700;color:var(--tx);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${label}</span>
                </div>
                <div style="display:flex;align-items:center;gap:3px;flex-shrink:0;">
                  <button class="layer-up-btn" data-id="${el.id}" style="background:var(--bg);border:1px solid var(--bd);border-radius:4px;padding:3px 5px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;color:var(--tx);" title="Bring Forward">${ICONS.up}</button>
                  <button class="layer-down-btn" data-id="${el.id}" style="background:var(--bg);border:1px solid var(--bd);border-radius:4px;padding:3px 5px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;color:var(--tx);" title="Send Backward">${ICONS.down}</button>
                  <button class="layer-del-btn" data-id="${el.id}" style="background:rgba(239,68,68,0.12);color:#ef4444;border:1px solid rgba(239,68,68,0.3);border-radius:4px;padding:3px 5px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;" title="Delete">${ICONS.trash}</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    `;

    p.querySelectorAll('.layer-item-row').forEach(row => {
      row.onclick = (e) => {
        if (e.target.closest('button')) return;
        const id = parseInt(row.dataset.id, 10);
        sel = new Set([id]);
        render();
        renderLayersPanel();
      };
    });

    p.querySelectorAll('.layer-up-btn').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const id = parseInt(btn.dataset.id, 10);
        const idx = els.findIndex(it => it.id === id);
        if (idx < els.length - 1) {
          const item = els.splice(idx, 1)[0];
          els.splice(idx + 1, 0, item);
          sel = new Set([id]);
          render();
          snap();
          renderLayersPanel();
        }
      };
    });

    p.querySelectorAll('.layer-down-btn').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const id = parseInt(btn.dataset.id, 10);
        const idx = els.findIndex(it => it.id === id);
        if (idx > 0) {
          const item = els.splice(idx, 1)[0];
          els.splice(idx - 1, 0, item);
          sel = new Set([id]);
          render();
          snap();
          renderLayersPanel();
        }
      };
    });

    p.querySelectorAll('.layer-del-btn').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const id = parseInt(btn.dataset.id, 10);
        els = els.filter(it => it.id !== id);
        sel.delete(id);
        render();
        snap();
        renderLayersPanel();
      };
    });
  }

  // ==========================================================================
  // BLUEPRINT REFERENCE GUIDE PANEL (Tracing Overlay / Underlay)
  // ==========================================================================
  function renderBlueprintGuidePanel() {
    const p = $('panel');
    if (!p) return;

    p.innerHTML = `
      <h3 style="display:flex;align-items:center;gap:6px;">
        <span></span> <span>Blueprint Guide (Tracing)</span>
      </h3>
      <div style="font-size:11px;color:var(--mu);margin-bottom:12px;line-height:1.45;background:rgba(0,0,0,0.08);border:1px solid rgba(0,0,0,0.25);border-radius:8px;padding:8px 10px;">
        Upload your client-approved template image. It will overlay directly onto the canvas with transparency so you can line up all boxes, tables, and text pixel-perfectly. You can adjust opacity or delete the guide when finished.
      </div>

      ${!referenceGuideUrl ? `
        <div id="blueprint-upload-dropzone" style="border:2px dashed #000000;border-radius:10px;padding:26px 14px;text-align:center;cursor:pointer;background:rgba(0,0,0,0.08);transition:all 0.2s ease;">
          <div style="font-size:36px;margin-bottom:8px;"></div>
          <div style="font-weight:800;font-size:13px;color:#fff;">Upload Approved Template Image</div>
          <div style="font-size:11px;color:#a78bfa;margin-top:4px;">PNG, JPG, or WebP</div>
          <input type="file" id="blueprint-file-input" accept="image/*" style="display:none;" />
        </div>
      ` : `
        <!-- Active Guide Controls -->
        <div style="border:1px solid var(--bd);border-radius:8px;padding:12px;background:var(--ui);margin-bottom:12px;">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;">
            <img src="${referenceGuideUrl}" style="width:48px;height:68px;object-fit:cover;border-radius:4px;border:1px solid #000000;" />
            <div style="flex:1;">
              <div style="font-size:12px;font-weight:800;color:#fff;">Blueprint Active</div>
              <div style="font-size:10.5px;color:#a78bfa;">Status: ${referenceGuideVisible ? 'Visible' : 'Hidden'}</div>
              <div style="font-size:10px;color:var(--mu);">Mode: ${referenceGuideLayer === 'overlay' ? 'Transparent Overlay (Front)' : 'Backdrop (Behind)'}</div>
            </div>
          </div>

          <!-- Opacity Slider -->
          <div style="margin-bottom:12px;background:rgba(0,0,0,0.2);padding:10px;border-radius:6px;border:1px solid var(--bd);">
            <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:var(--tx);margin-bottom:6px;">
              <span>Guide Opacity (Transparency)</span>
              <b id="blueprint-op-val" style="color:#a78bfa;font-family:monospace;font-size:12px;">${Math.round(referenceGuideOpacity * 100)}%</b>
            </div>
            <input type="range" id="blueprint-op-slider" min="0.05" max="1" step="0.05" value="${referenceGuideOpacity}" style="width:100%;cursor:pointer;" />
            <div style="display:flex;gap:4px;margin-top:6px;">
              <button class="pb blueprint-op-preset" data-val="0.2" style="flex:1;margin:0;padding:4px;font-size:10px;text-align:center;">20%</button>
              <button class="pb blueprint-op-preset" data-val="0.4" style="flex:1;margin:0;padding:4px;font-size:10px;text-align:center;">40%</button>
              <button class="pb blueprint-op-preset" data-val="0.6" style="flex:1;margin:0;padding:4px;font-size:10px;text-align:center;">60%</button>
              <button class="pb blueprint-op-preset" data-val="0.8" style="flex:1;margin:0;padding:4px;font-size:10px;text-align:center;">80%</button>
            </div>
          </div>

          <!-- Visibility & Layer Toggles -->
          <button id="btn-toggle-blueprint-vis" class="pb" style="width:100%;display:flex;align-items:center;justify-content:center;gap:6px;font-weight:700;margin-bottom:8px;">
            <span>${referenceGuideVisible ? 'Hide Blueprint Guide' : 'Show Blueprint Guide'}</span>
          </button>
          <button id="btn-toggle-blueprint-layer" class="pb" style="width:100%;display:flex;align-items:center;justify-content:center;gap:6px;font-weight:700;margin-bottom:12px;">
            <span>Switch to ${referenceGuideLayer === 'overlay' ? 'Behind Elements' : 'Front Overlay'}</span>
          </button>
          
          <!-- Replace or Delete -->
          <div style="display:flex;gap:6px;">
            <button id="btn-replace-blueprint" class="pb" style="flex:1;margin:0;padding:8px;font-size:11px;font-weight:700;text-align:center;">
              Replace Image
            </button>
            <button id="btn-delete-blueprint" class="pb" style="flex:1;margin:0;padding:8px;font-size:11px;font-weight:800;background:#dc2626;color:#fff;border:none;text-align:center;">
              Delete Guide
            </button>
          </div>
          <input type="file" id="blueprint-file-input" accept="image/*" style="display:none;" />
        </div>
      `}
    `;

    // Event handlers
    const dropzone = $('blueprint-upload-dropzone');
    const fileInput = $('blueprint-file-input');
    const replaceBtn = $('btn-replace-blueprint');
    if (dropzone && fileInput) {
      dropzone.onclick = () => fileInput.click();
    }
    if (replaceBtn && fileInput) {
      replaceBtn.onclick = () => fileInput.click();
    }
    if (fileInput) {
      fileInput.onchange = async (ev) => {
        const file = ev.target.files?.[0];
        if (!file) return;
        toast('Loading blueprint image...');
        const dataUrl = await compressImageFile(file, 2000, 2800, 0.92);
        if (!dataUrl) {
          toast('Failed to load image');
          return;
        }
        referenceGuideUrl = dataUrl;
        referenceGuideVisible = true;
        try {
          localStorage.setItem('canva-reference-guide-url', dataUrl);
          localStorage.setItem('canva-reference-guide-vis', 'true');
        } catch (_) {}
        updateBlueprintGuideDom();
        renderBlueprintGuidePanel();
        toast('Blueprint guide image placed on canvas! Adjust opacity to trace.');
      };
    }

    const opSlider = $('blueprint-op-slider');
    const opVal = $('blueprint-op-val');
    if (opSlider) {
      opSlider.oninput = () => {
        referenceGuideOpacity = parseFloat(opSlider.value);
        if (opVal) opVal.textContent = `${Math.round(referenceGuideOpacity * 100)}%`;
        try {
          localStorage.setItem('canva-reference-guide-op', String(referenceGuideOpacity));
        } catch (_) {}
        updateBlueprintGuideDom();
      };
    }

    p.querySelectorAll('.blueprint-op-preset').forEach(btn => {
      btn.onclick = () => {
        const val = parseFloat(btn.dataset.val);
        referenceGuideOpacity = val;
        if (opSlider) opSlider.value = String(val);
        if (opVal) opVal.textContent = `${Math.round(val * 100)}%`;
        try {
          localStorage.setItem('canva-reference-guide-op', String(val));
        } catch (_) {}
        updateBlueprintGuideDom();
      };
    });

    const toggleVisBtn = $('btn-toggle-blueprint-vis');
    if (toggleVisBtn) {
      toggleVisBtn.onclick = () => {
        referenceGuideVisible = !referenceGuideVisible;
        try {
          localStorage.setItem('canva-reference-guide-vis', String(referenceGuideVisible));
        } catch (_) {}
        updateBlueprintGuideDom();
        renderBlueprintGuidePanel();
        toast(referenceGuideVisible ? 'Blueprint Guide Visible' : 'Blueprint Guide Hidden');
      };
    }

    const toggleLayerBtn = $('btn-toggle-blueprint-layer');
    if (toggleLayerBtn) {
      toggleLayerBtn.onclick = () => {
        referenceGuideLayer = referenceGuideLayer === 'overlay' ? 'underlay' : 'overlay';
        try {
          localStorage.setItem('canva-reference-guide-layer', referenceGuideLayer);
        } catch (_) {}
        updateBlueprintGuideDom();
        renderBlueprintGuidePanel();
        toast(`Blueprint Guide moved to ${referenceGuideLayer === 'overlay' ? 'Front Overlay' : 'Background'}`);
      };
    }

    const deleteBtn = $('btn-delete-blueprint');
    if (deleteBtn) {
      deleteBtn.onclick = () => {
        referenceGuideUrl = '';
        referenceGuideVisible = false;
        try {
          localStorage.removeItem('canva-reference-guide-url');
        } catch (_) {}
        updateBlueprintGuideDom();
        renderBlueprintGuidePanel();
        toast('Blueprint Guide Image Removed');
      };
    }
  }

  // ==========================================================================
  // SAVE & APPLY TO SYSTEM
  // ==========================================================================
  async function saveAndApplyToSystem() {
    if (!store.settings) store.settings = {};
    if (!store.settings.invoiceCustomizer) store.settings.invoiceCustomizer = {};

    const cleanCanvasElements = JSON.parse(JSON.stringify(els));
    const cleanUploads = JSON.parse(JSON.stringify(store.settings.invoiceCustomizer.uploadsLibrary || []));
    const wm = findWatermarkElement();

    store.settings.activeBetaDesign = cleanCanvasElements;
    store.settings.invoiceCustomizer.canvasElements = cleanCanvasElements;
    store.settings.invoiceCustomizer.uploadsLibrary = cleanUploads;
    store.settings.invoiceCustomizer.paperSize = currentPaperSize;
    if (wm) {
      store.settings.invoiceCustomizer.showWatermark = true;
      store.settings.invoiceCustomizer.watermarkUrl = wm.src;
      store.settings.invoiceCustomizer.watermarkOpacity = wm.op;
      store.settings.invoiceCustomizer.watermarkSize = wm.w;
      store.settings.invoiceCustomizer.watermarkRotation = wm.rot;
      store.settings.invoiceCustomizer.watermarkGrayscale = wm.grayscale !== false;
    }

    if (Array.isArray(store.settings.customTemplates)) {
      store.settings.customTemplates.forEach(tpl => {
        if (tpl && tpl.config) {
          tpl.config.canvasElements = JSON.parse(JSON.stringify(cleanCanvasElements));
          tpl.config.uploadsLibrary = JSON.parse(JSON.stringify(cleanUploads));
          tpl.config.paperSize = currentPaperSize;
          if (wm) {
            tpl.config.showWatermark = true;
            tpl.config.watermarkUrl = wm.src;
            tpl.config.watermarkOpacity = wm.op;
            tpl.config.watermarkSize = wm.w;
            tpl.config.watermarkRotation = wm.rot;
            tpl.config.watermarkGrayscale = wm.grayscale !== false;
          }
        }
      });
    }

    if (typeof store.updateInvoiceCustomizer === 'function') {
      store.updateInvoiceCustomizer(store.settings.invoiceCustomizer);
    }

    const now = Date.now();
    if (store?.settings) {
      store.settings.activeBetaTemplate = currentTplName || 'sample';
      store.settings.activeBetaDesign = JSON.parse(JSON.stringify(cleanCanvasElements));
      store.settings.activeBetaDesignUpdatedAt = now;
      if (!store.settings.betaInvoiceTemplates) store.settings.betaInvoiceTemplates = {};
      if (currentTplName) {
        store.settings.betaInvoiceTemplates[currentTplName] = JSON.parse(JSON.stringify(cleanCanvasElements));
        const isOfficial = !currentTplName.toLowerCase().includes('copy') && (
          currentTplName === 'Official Authentic A4 Print' ||
          currentTplName === 'Official A4 Print' ||
          currentTplName === 'Official A4 Print (Authentic)' ||
          currentTplName === 'TECH TRIBE OFFICIAL (Final)' ||
          currentTplName === 'TECH TRIBE OFFICIAL' ||
          currentTplName === 'sample' ||
          currentTplName === 'Sample'
        );
        if (isOfficial) {
          store.settings.betaInvoiceTemplates['Official Authentic A4 Print'] = JSON.parse(JSON.stringify(cleanCanvasElements));
          store.settings.betaInvoiceTemplates['TECH TRIBE OFFICIAL (Final)'] = JSON.parse(JSON.stringify(cleanCanvasElements));
          store.settings.betaInvoiceTemplates['TECH TRIBE OFFICIAL'] = JSON.parse(JSON.stringify(cleanCanvasElements));
          store.settings.betaInvoiceTemplates['sample'] = JSON.parse(JSON.stringify(cleanCanvasElements));
        }
        if (typeof store.markTemplateSaved === 'function') {
          store.markTemplateSaved(currentTplName);
        }
      }
    }

    if (typeof customTemplates === 'object' && customTemplates && currentTplName) {
      customTemplates[currentTplName] = JSON.parse(JSON.stringify(cleanCanvasElements));
      const isOfficial = !currentTplName.toLowerCase().includes('copy') && (
        currentTplName === 'Official Authentic A4 Print' ||
        currentTplName === 'Official A4 Print' ||
        currentTplName === 'Official A4 Print (Authentic)' ||
        currentTplName === 'TECH TRIBE OFFICIAL (Final)' ||
        currentTplName === 'TECH TRIBE OFFICIAL' ||
        currentTplName === 'sample' ||
        currentTplName === 'Sample'
      );
      if (isOfficial) {
        customTemplates['Official Authentic A4 Print'] = JSON.parse(JSON.stringify(cleanCanvasElements));
        customTemplates['TECH TRIBE OFFICIAL (Final)'] = JSON.parse(JSON.stringify(cleanCanvasElements));
        customTemplates['TECH TRIBE OFFICIAL'] = JSON.parse(JSON.stringify(cleanCanvasElements));
        customTemplates['sample'] = JSON.parse(JSON.stringify(cleanCanvasElements));
      }
      try {
        localStorage.setItem('inv-custom-templates', JSON.stringify(customTemplates));
      } catch (_) {}
    }

    if (typeof store.syncBetaTemplatesToCustomTemplates === 'function') {
      store.syncBetaTemplatesToCustomTemplates(false);
    }

    if (typeof store.persist === 'function') {
      store.persist(false, 'Commit Beta Customizer Design', true);
    }

    try {
      const sysId = store.activeSystem || 'solutions';
      localStorage.setItem(`tt_local_settings_${sysId}`, JSON.stringify(store.settings));
      localStorage.setItem('inv-design', JSON.stringify(cleanCanvasElements));
      localStorage.setItem('inv-design-tpl', currentTplName || 'sample');
      localStorage.setItem('inv-design-time', String(now));
    } catch (e) {
      console.warn('[Beta Customizer] LocalStorage write note:', e);
    }

    updateCloudSyncBadge(true, 'Saved to Cloud');
    toast('Template saved & applied system-wide and synced to Firebase Cloud!');
  }

  // Initialization (Smart Timestamp-Aware with LocalStorage & Cloud Merge)
  try {
    const rawLocalTime = Number(localStorage.getItem('inv-design-time') || 0);
    const storeDesignTime = Number(store?.settings?.activeBetaDesignUpdatedAt || 0);
    const activeTplName = store?.settings?.activeBetaTemplate || localStorage.getItem('inv-design-tpl') || 'sample';
    currentTplName = activeTplName;

    let candidate = null;
    let localCandidate = null;
    try {
      const s = localStorage.getItem('inv-design');
      if (s) {
        const parsed = JSON.parse(s);
        if (Array.isArray(parsed) && parsed.length > 0) {
          localCandidate = parsed;
        }
      }
    } catch (_) {}

    const storeCandidate = (store?.settings?.activeBetaDesign && Array.isArray(store.settings.activeBetaDesign) && store.settings.activeBetaDesign.length > 0)
      ? store.settings.activeBetaDesign
      : null;

    // Check if the current template is a saved custom template (not protected/official)
    const isCustomTemplate = currentTplName && !PROTECTED_TPL.includes(currentTplName);
    const customSaved = isCustomTemplate ? (
      (customTemplates && Array.isArray(customTemplates[currentTplName]) && customTemplates[currentTplName].length > 0 ? customTemplates[currentTplName] : null) ||
      (store?.settings?.betaInvoiceTemplates && Array.isArray(store.settings.betaInvoiceTemplates[currentTplName]) && store.settings.betaInvoiceTemplates[currentTplName].length > 0 ? store.settings.betaInvoiceTemplates[currentTplName] : null)
    ) : null;

    const isOfficial = PROTECTED_TPL.includes(currentTplName);
    const localTplMatches = localStorage.getItem('inv-design-tpl') === currentTplName || (isOfficial && PROTECTED_TPL.includes(localStorage.getItem('inv-design-tpl')));
    const storeTplMatches = store?.settings?.activeBetaTemplate === currentTplName || (isOfficial && PROTECTED_TPL.includes(store?.settings?.activeBetaTemplate));

    if (customSaved) {
      candidate = customSaved;
    } else if (localCandidate && localTplMatches && rawLocalTime >= storeDesignTime) {
      candidate = localCandidate;
    } else if (storeCandidate && storeTplMatches) {
      candidate = storeCandidate;
    } else if (localCandidate && localTplMatches) {
      candidate = localCandidate;
    } else {
      candidate = getTplElements(currentTplName);
    }

    if (candidate && Array.isArray(candidate) && candidate.length > 0) {
      els = JSON.parse(JSON.stringify(candidate));
      // Remove any duplicate background rect in meta number box area
      els = els.filter(e => !(e.type === 'rect' && e.x >= 20 && e.x <= 100 && e.y >= 200 && e.y <= 275 && e.w >= 200 && e.w <= 480));
      let keptMetaNumber = false;
      els = els.filter(e => {
        if (e.type === 'text') {
          const t = e.text || '';
          if (t.includes('NUMBER') || t.includes('IN-TS-') || t.includes('QT-TS-')) {
            if (keptMetaNumber) return false;
            keptMetaNumber = true;
          }
        }
        return true;
      });
      // Migrate any table element in saved candidate
      els.forEach(el => {
        if (el.type === 'table' && el.html) {
          try {
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = el.html;
            const thead = tempDiv.querySelector('thead');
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
              });
              const hasWarCol = ths.some(th => th.textContent.includes('War'));
              const unitIdx = ths.findIndex(th => th.textContent.includes('Unit Price'));
              if (!hasWarCol && unitIdx !== -1) {
                const warTh = document.createElement('th');
                warTh.textContent = 'War.';
                ths[unitIdx].after(warTh);
              }
              const trHead = thead.querySelector('tr');
              if (trHead) trHead.style.background = '#dbeafe';
              const allThs = Array.from(thead.querySelectorAll('th'));
              allThs.forEach(th => {
                th.style.border = '1px solid #93c5fd';
                th.style.background = '#dbeafe';
                th.style.color = '#000000';
                th.style.fontWeight = '900';
                th.style.fontSize = '8.5pt';
                th.style.verticalAlign = 'middle';
                th.style.lineHeight = '1.2';
                th.style.textAlign = 'center';
                const txt = th.textContent.trim();
                if (txt === 'No' || txt === '#') th.style.width = '5.5%';
                else if (txt.includes('Description')) th.style.width = '39%';
                else if (txt.includes('Unit Price')) th.style.width = '12%';
                else if (txt === 'War.' || txt === 'Warr' || txt.includes('Warranty')) { th.textContent = 'War.'; th.style.width = '8%'; }
                else if (txt.includes('Discount Amount') || txt.includes('Discount Price')) th.style.width = '14%';
                else if (txt.includes('Qty')) th.style.width = '7.5%';
                else if (txt.includes('Amount')) th.style.width = '14%';
              });
              const trs = tempDiv.querySelectorAll('tbody tr');
              trs.forEach(tr => {
                const tds = Array.from(tr.querySelectorAll('td'));
                tds.forEach(td => {
                  td.style.background = '#ffffff';
                  td.style.border = '1px solid #c9d3e6';
                });
                if (tds.length === 6) {
                  const warrTd = document.createElement('td');
                  warrTd.setAttribute('style', 'border:1px solid #c9d3e6;padding:0 4px;height:23px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:9pt;color:#000000;text-align:center;background:#ffffff;');
                  const descText = tds[1]?.textContent || '';
                  warrTd.textContent = formatShortWarranty('', descText);
                  tds[2].after(warrTd);
                }
              });
              el.html = tempDiv.innerHTML;
            }
          } catch (_) {}
        }
      });
      els = ensureTotalsParity(els);
      uid = Math.max(1000, ...els.map((e) => +e.id || 0)) + 1;
    }
  } catch (err) {
    console.warn('[Beta Customizer] Error initializing elements:', err);
  }

  if (!els || !Array.isArray(els) || els.length === 0) {
    currentTplName = 'Nintavur Chess Union Bill';
    els = getTplElements('Nintavur Chess Union Bill', true);
    uid = Math.max(1001, ...els.map((e) => +e.id || 0)) + 1;
    const now = Date.now();
    if (store?.settings) {
      store.settings.activeBetaDesign = JSON.parse(JSON.stringify(els));
      store.settings.activeBetaTemplate = currentTplName;
      store.settings.activeBetaDesignUpdatedAt = now;
    }
    try {
      localStorage.setItem('inv-design', JSON.stringify(els));
      localStorage.setItem('inv-design-tpl', currentTplName);
      localStorage.setItem('inv-design-time', String(now));
    } catch (_) {}
  } else {
    els = ensureTotalsParity(els);
  }
  // Expose engine controls to window for inline HTML event handlers
  window.undo = undo;
  window.redo = redo;
  window.zoom = zoom;
  window.up = up;
  window.tg = tg;
  window.al = al;
  window.ord = ord;
  window.group = group;
  window.ungroup = ungroup;
  window.dup = dup;
  window.del = del;
  window.addRow = addRow;
  window.calc = calc;
  window.add = add;
  window.put = put;
  window.addImageToCanvas = addImageToCanvas;
  window.panel = panel;
  window.loadT = loadT;
  window.cloneTpl = cloneTpl;
  window.deleteTpl = deleteTpl;
  window.getDeletedTemplates = getDeletedTemplates;
  window.recoverDeletedTemplate = recoverDeletedTemplate;
  window.permanentlyDeleteTemplate = permanentlyDeleteTemplate;
  window.renameTpl = renameTpl;
  window.saveCurrentAsTemplate = saveCurrentAsTemplate;
  window.createNewTemplateFlow = createNewTemplateFlow;
  window.toggleColorPopup = toggleColorPopup;
  window.closeColorPopup = closeColorPopup;
  window.openNativeColorPicker = openNativeColorPicker;
  window.applyColor = applyColor;
  window.saveAndApplyToSystem = saveAndApplyToSystem;
  window.findWatermarkElement = findWatermarkElement;
  window.renderWatermarkPanel = renderWatermarkPanel;
  window.findFooterElement = findFooterElement;
  window.renderFooterPanel = renderFooterPanel;
  window.renderDocSettingsPanel = renderDocSettingsPanel;
  window.renderLayersPanel = renderLayersPanel;

  function deleteUploadedAsset(id) {
    if (!store?.settings?.invoiceCustomizer?.uploadsLibrary) return;
    store.settings.invoiceCustomizer.uploadsLibrary = store.settings.invoiceCustomizer.uploadsLibrary.filter(a => a.id !== id);
    if (typeof store.persist === 'function') {
      store.persist(false, 'Delete image from library', true);
    }
    panel('up', 1);
    toast('Image removed from library');
  }
  window.deleteUploadedAsset = deleteUploadedAsset;

  window.E = E;
  window.$ = $;

  // Auto-flush pending saves before unload, pagehide, or visibility change
  const flushPendingSave = () => {
    try {
      const active = document.activeElement;
      if (active && (active.isContentEditable || active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) {
        active.blur();
      }
    } catch (_) {}
    const now = Date.now();
    try {
      const s = JSON.stringify(els);
      localStorage.setItem('inv-design', s);
      localStorage.setItem('inv-design-tpl', currentTplName || 'sample');
      localStorage.setItem('inv-design-time', String(now));
      if (typeof customTemplates === 'object' && customTemplates && currentTplName) {
        customTemplates[currentTplName] = JSON.parse(s);
        localStorage.setItem('inv-custom-templates', JSON.stringify(customTemplates));
      }
      if (store?.settings) {
        store.settings.activeBetaDesign = els;
        store.settings.activeBetaTemplate = currentTplName || 'sample';
        store.settings.activeBetaDesignUpdatedAt = now;
        if (store.settings.betaInvoiceTemplates && currentTplName) {
          store.settings.betaInvoiceTemplates[currentTplName] = JSON.parse(s);
        }
        const sysId = store.activeSystem || 'solutions';
        localStorage.setItem(`tt_local_settings_${sysId}`, JSON.stringify(store.settings));
      }
    } catch (_) {}

    if (_betaCloudSaveTimer) {
      clearTimeout(_betaCloudSaveTimer);
      _betaCloudSaveTimer = null;
      if (typeof store?.persist === 'function') {
        store.persist(true, 'Flush beta customizer on unload', false);
      }
    }
  };

  window.addEventListener('beforeunload', flushPendingSave);
  window.addEventListener('pagehide', flushPendingSave);
  const handleVisChange = () => {
    if (document.visibilityState === 'hidden') flushPendingSave();
  };
  document.addEventListener('visibilitychange', handleVisChange);

  applyPaperSize(currentPaperSize);
  render();
  snap();
  panel('tpl', 1);
  fit();
  updateHeaderCurrentTemplate();

  // Multi-Admin Real-Time Cloud Synchronization
  startLiveSync();
  let unsub = null;
  if (store?.subscribe) {
    unsub = store.subscribe(() => {
      const changed = syncAllCustomTemplates();

      // Live cross-browser sync: if another browser/device saved a newer design, show it here
      try {
        const cloudTime = Number(store?.settings?.activeBetaDesignUpdatedAt || 0);
        const localTime = Number(localStorage.getItem('inv-design-time') || 0);
        const cloudDesign = store?.settings?.activeBetaDesign;
        const cloudTpl = store?.settings?.activeBetaTemplate;
        const editing = store?.isSaving === true || (Date.now() - lastLocalEditT < 15000);
        // Only adopt cloud design if not actively editing AND it matches the current template
        if (!editing && cloudTpl && cloudTpl === currentTplName && cloudTime > localTime && Array.isArray(cloudDesign) && cloudDesign.length > 0
            && JSON.stringify(cloudDesign) !== JSON.stringify(els)) {
          els = JSON.parse(JSON.stringify(cloudDesign));
          uid = Math.max(1000, ...els.map((e) => +e.id || 0)) + 1;
          localStorage.setItem('inv-design', JSON.stringify(els));
          localStorage.setItem('inv-design-tpl', currentTplName);
          localStorage.setItem('inv-design-time', String(cloudTime));
          sel.clear();
          render();
          H = [JSON.stringify(els)];
          HI = 0;
          updateHistoryUI();
          updateCloudSyncBadge(true, 'Live Synced');
          if (AP === 'tpl') renderTplPanel();
        }
      } catch (err) {
        console.warn('[Beta Customizer] live cloud apply note:', err);
      }
      // If the currently viewed template was deleted on another browser/device, switch immediately
      if (currentTplName && (store?.isTemplateDeleted ? store.isTemplateDeleted(currentTplName) : false)) {
        const available = Object.keys(TPL)[0] || 'Official Authentic A4 Print';
        loadT(available);
      }
      if (changed) {
        if (AP === 'tpl') {
          renderTplPanel();
        }
        updateCloudSyncBadge(true, 'Live Synced');
      }
    });
  }

  if (typeof window.__cleanupBetaCustomizer === 'function') {
    try { window.__cleanupBetaCustomizer(); } catch (_) {}
  }
  window.__cleanupBetaCustomizer = () => {
    if (typeof unsub === 'function') unsub();
    liveUnsubs.forEach((fn) => { try { if (typeof fn === 'function') fn(); } catch (_) {} });
    liveUnsubs = [];
    window.removeEventListener('beforeunload', flushPendingSave);
    window.removeEventListener('pagehide', flushPendingSave);
    document.removeEventListener('visibilitychange', handleVisChange);
    flushPendingSave();
  };
}
