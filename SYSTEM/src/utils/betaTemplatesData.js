// ==========================================================================
// CANVA PRO BETA INVOICE TEMPLATES - Shared Engine & Definitions
// ==========================================================================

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
  const bankDetailsFormatted = `Bank    : ${bankNameFull || '-'}\nAccount : ${bankAcc || '-'}\nPayee   : ${bankHolder || '-'}`;

  const compName = (s.companyName || s.compName || 'NINTAVUR CHESS UNION').toUpperCase();
  const regNumOnly = s.regNo || s.companyRegNumber || '';
  const regNo = regNumOnly ? `REG NO : ${regNumOnly}` : '';
  const compAddress = s.address || s.companyAddress || '';
  const compPhone = s.phone || s.companyPhone || '';
  const compEmail = s.email || s.companyEmail || '';
  const rawBranches = s.branches || s.companyBranches || '';
  const compBranches = rawBranches ? (rawBranches.toLowerCase().startsWith('branches:') ? rawBranches : `Branches: ${rawBranches}`) : '';
  const compTagline = s.tagline || s.companyTagline || '';
  const compContact = [
    compAddress,
    compPhone ? `Tel / Whatsapp : ${compPhone}` : '',
    compBranches,
    compEmail
  ].filter(Boolean).join('\n');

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

export function formatShortWarranty(warranty, name = '') {
  const raw = String(warranty || '').trim();
  const source = raw || String(name || '');

  // 1. Month patterns: e.g., "6 Months", "06 Months", "06M", "6M", "02M", "2 Months"
  const monMatch = source.match(/(\d+)\s*(?:months?|mons?|m\b)/i) || source.match(/\(0?(\d+)M\)/i);
  if (monMatch) {
    const num = parseInt(monMatch[1], 10);
    return `${String(num).padStart(2, '0')} mon`;
  }

  // 2. Year patterns: e.g., "1 Year", "01 Year", "2 Years", "02Y", "1Y", "3Y"
  const yrMatch = source.match(/(\d+)\s*(?:years?|yrs?|y\b)/i) || source.match(/\(0?(\d+)Y\)/i);
  if (yrMatch) {
    const num = parseInt(yrMatch[1], 10);
    return `${String(num).padStart(2, '0')}yr`;
  }

  const lower = source.toLowerCase();
  if (lower.includes('no warranty') || lower === 'no' || lower === 'none') {
    return '-';
  }
  if (lower.includes('standard') || lower.includes('service')) {
    return '01yr';
  }
  if (raw) {
    return raw.length > 8 ? raw.slice(0, 8) : raw;
  }
  return '-';
}

export function buildBetaTemplateDefinitions(store, customMk) {
  let elementUid = 1;
  const mk = customMk || ((t, o) => Object.assign({
    id: elementUid++,
    type: t,
    x: 60,
    y: 60,
    w: 200,
    h: 50,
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
    g: 0,
    lock: 0
  }, o));

  const TBL = (r) =>
    '<table><tr><th>Description</th><th>Qty</th><th>Price</th><th>Total</th></tr>' +
    r.map((x) => '<tr>' + x.map((c) => '<td>' + c + '</td>').join('') + '</tr>').join('') +
    '</table>';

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
    ['Monthly Chess Coaching Fee (Master Squad)', '4,500.00'],
    ['FIDE Rated Rapid Tournament Entry Fee', '2,000.00'],
    ['Staunton Weighted Tournament Chess Set & Board', '6,500.00'],
    ['DGT Digital Chess Clock (FIDE Approved)', '14,500.00'],
    ['Grandmaster Endgame & Tactics Workbook', '1,800.00'],
    ['Private 1-on-1 FIDE Master Coaching Session', '3,500.00']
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

  const TBL_TT = (headerBg, headerColor, borderColor, altRowBg, textColor) =>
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

  const FEE_SAMPLE_ROWS = [
    ['Monthly Chess Tuition Fee — Advanced / Master Squad', 'December 2026', '-', '6,000.00'],
    ['FIDE Rated Rapid Championship — Entry Fee', 'December 2026', '-', '2,000.00'],
    ['1-on-1 Grandmaster Endgame Coaching Session', 'December 2026', '500.00', '3,000.00']
  ];

  const TBL_ACADEMY_BILL =
    '<table style="font-size:9.5pt;border-collapse:collapse;table-layout:fixed;width:100%;color:#0f172a;font-family:Helvetica,Arial,sans-serif;">' +
    '<thead><tr style="height:36px;background:#0f172a;">' +
    '<th style="width:7%;font-weight:800;font-size:8.5pt;color:#ffffff;text-align:center;padding:0 4px;vertical-align:middle;border:1px solid #0f172a;background:#0f172a;">#</th>' +
    '<th style="width:45%;font-weight:800;font-size:8.5pt;color:#ffffff;text-align:left;padding:0 8px;vertical-align:middle;border:1px solid #0f172a;background:#0f172a;">FEE / COACHING DESCRIPTION</th>' +
    '<th style="width:18%;font-weight:800;font-size:8.5pt;color:#ffffff;text-align:center;padding:0 6px;vertical-align:middle;border:1px solid #0f172a;background:#0f172a;">FEE PERIOD</th>' +
    '<th style="width:13%;font-weight:800;font-size:8.5pt;color:#ffffff;text-align:right;padding:0 6px;vertical-align:middle;border:1px solid #0f172a;background:#0f172a;">WAIVER / DISC.</th>' +
    '<th style="width:17%;font-weight:800;font-size:8.5pt;color:#ffffff;text-align:right;padding:0 8px;vertical-align:middle;border:1px solid #0f172a;background:#0f172a;">AMOUNT (Rs.)</th>' +
    '</tr></thead><tbody>' +
    FEE_SAMPLE_ROWS.map((g, i) => {
      const bg = i % 2 === 1 ? '#f8fafc' : '#ffffff';
      const c = `border-bottom:1px solid #4ade80;padding:0 8px;height:34px;font-size:9.5pt;color:#0f172a;background:${bg};`;
      return `<tr><td style="${c}text-align:center">${i + 1}</td><td style="${c}text-align:left;font-weight:600;">${g[0]}</td><td style="${c}text-align:center">${g[1]}</td><td style="${c}text-align:right">${g[2]}</td><td style="${c}text-align:right;font-weight:700;">${g[3]}</td></tr>`;
    }).join('') +
    '</tbody></table>';

  const nintavurChessUnionBill = () => [
    // 1. Deep Slate Top Header Banner
    R_(0, 0, 794, 172, '#0f172a', 0),

    // 2. Neon Green Left Accent Block
    R_(36, 0, 232, 172, '#39ff14', 0),

    // 3. NINTAVUR CHESS UNION Logo inside Green Block
    mk('img', { src: store?.settings?.companyLogoLeftUrl || store?.settings?.logoUrl || '/assets/nintavur_chess_union_logo.png', x: 96, y: 14, w: 112, h: 84 }),

    // 4. Academy Brand Name inside Green Block
    T_(42, 102, 220, 26, 'NINTAVUR', 19, '#0f172a', 1, { al: 'center', font: 'Helvetica, Arial, sans-serif' }),
    T_(42, 130, 220, 20, 'CHESS UNION', 11.5, '#0f172a', 1, { al: 'center', font: 'Helvetica, Arial, sans-serif' }),

    // 5. Right-Aligned Academy Contact Details on Dark Header
    T_(440, 32, 314, 108, [
      ls.compAddress || 'Colombo Grandmaster HQ, Sri Lanka',
      ls.compPhone ? `Tel / WA: ${ls.compPhone}` : 'Tel / WA: 077 000 0000',
      ls.compEmail || 'info@nintavurchess.lk',
      'www.nintavurchess.lk'
    ].filter(Boolean).join('\n'), 10.5, '#f8fafc', 0, { al: 'right', lh: 1.5 }),

    // 6. Title "OFFICIAL FEE RECEIPT" & Right Date Pill
    T_(48, 196, 390, 38, 'OFFICIAL FEE RECEIPT', 23, '#0f172a', 1, { font: 'Helvetica, Arial, sans-serif' }),
    T_(470, 203, 70, 24, 'DATE:', 10.5, '#0f172a', 1, { al: 'right' }),
    R_(548, 198, 198, 28, '#f1f5f9', 4),
    T_(552, 203, 190, 20, '03/12/2026', 10.5, '#0f172a', 1, { al: 'center' }),

    // 7. Student Info Card (Left) & Receipt Meta (Right)
    R_(48, 242, 410, 58, '#f8fafc', 6, { bc: '#cbd5e1', bw: 1 }),
    T_(58, 248, 390, 48, 'STUDENT: Aarav Wijesinghe (NCU-STU-0001)\nBRANCH: Colombo Grandmaster HQ · Batch: Master Squad\nPARENT TEL: 0778100101', 9.5, '#0f172a', 1, { lh: 1.45 }),
    T_(470, 246, 276, 48, 'RECEIPT NO : NCU-2026-00001\nPAYMENT MODE : Bank Transfer\nSTATUS : PAID', 9.8, '#334155', 1, { al: 'right', lh: 1.5 }),

    // 8. Soft Tinted Section Banner: TUITION & ACADEMY FEE BREAKDOWN
    R_(0, 314, 794, 32, '#f1f5f9', 0),
    T_(0, 321, 794, 20, 'TUITION & ACADEMY FEE BREAKDOWN', 11.5, '#0f172a', 1, { al: 'center' }),

    // 9. Black-Header Fee Table with Green Dividers
    mk('table', { x: 48, y: 362, w: 698, h: 310, size: 9.5, html: TBL_ACADEMY_BILL, styleVariant: 'academy_bill' }),

    // 10. Total Fee Strip Bar
    R_(396, 688, 350, 40, '#f1f5f9', 0, { bw: 0 }),
    mk('line', { x: 396, y: 728, w: 350, h: 2, fill: '#0f172a' }),
    T_(410, 698, 165, 22, 'TOTAL FEE PAYABLE', 11.5, '#0f172a', 1, { al: 'left' }),
    T_(580, 698, 154, 22, 'Rs. 11,000.00', 12.5, '#0f172a', 1, { al: 'right' }),

    // 11. Right-Aligned Tuition Summary (Waiver / Net / Paid / Balance)
    T_(450, 748, 296, 86, 'Scholarship / Waiver (Rs.) - 500.00\nNet Fee Payable - Rs. 11,000.00\nAmount Paid - Rs. 11,000.00\nBalance Due - Rs. 0.00', 10.5, '#0f172a', 1, { al: 'right', lh: 1.55 }),

    // 12. Green Bottom Accent Line & Footer Thank-You Note
    mk('line', { x: 0, y: 1020, w: 794, h: 4, fill: '#4ade80' }),
    T_(48, 1038, 698, 44, 'Thank you for being part of NINTAVUR CHESS UNION.\nThis is an official student tuition & academy fee receipt.', 10.5, '#0f172a', 1, { al: 'center', it: 1, lh: 1.45 })
  ];

  return {
    'Nintavur Chess Union Bill': () => nintavurChessUnionBill(),
    'Official Authentic A4 Print': () => nintavurChessUnionBill()
  };
}

export function getBetaTemplateElements(name, store) {
  if (!name) {
    name = 'Official Authentic A4 Print';
  }
  const tpls = buildBetaTemplateDefinitions(store);
  if (tpls[name]) return tpls[name]();
  return tpls['Official Authentic A4 Print'] ? tpls['Official Authentic A4 Print']() : [];
}
