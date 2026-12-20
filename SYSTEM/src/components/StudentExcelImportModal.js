// ==========================================================================
// NINTAVUR CHESS UNION — BULK EXCEL / CSV STUDENT IMPORTER WITH EMAIL ACCESS
// - Upload .xlsx / .xls / .csv spreadsheet -> auto-maps columns
// - Assigns all imported students to the selected Branch (auto-seats in 3D!)
// - Automatically provisions Gmail Student Portal login access in Cloudflare D1
// - Includes 1-click Download Excel Template (.xlsx)
// ==========================================================================
import { escapeHtml, showToast } from '../utils/helpers.js';
import { Icon } from '../utils/uiSystem.js';
import { cloudflareUpsertUser } from '../store/cloudflareService.js';

function normHeader(h) {
  return String(h || '')
    .replace(/['’`]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function pickField(rowObj, aliases) {
  const keys = Object.keys(rowObj || {});
  for (const alias of aliases) {
    for (const k of keys) {
      const nk = normHeader(k);
      if (nk === alias || nk.includes(alias)) {
        const val = rowObj[k];
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          return String(val).trim();
        }
      }
    }
  }
  return '';
}

function normalizeAgeCategory(raw) {
  const s = String(raw || '').toUpperCase().replace(/\s+/g, '');
  if (['U6', 'U7', 'U8', 'U9', 'U10', 'U11', 'U12', 'U13', 'U14', 'U15', 'U16', 'U17', 'U18', 'U20', 'OPEN'].includes(s)) return s;
  const n = Number(String(raw || '').replace(/[^\d]/g, ''));
  if (n > 0 && n <= 8) return 'U8';
  if (n > 8 && n <= 10) return 'U10';
  if (n > 10 && n <= 12) return 'U12';
  if (n > 12 && n <= 14) return 'U14';
  if (n > 14 && n <= 16) return 'U16';
  if (n > 16 && n <= 18) return 'U18';
  return 'U12';
}

function normalizeGender(raw) {
  const s = String(raw || '').toLowerCase().trim();
  if (s.startsWith('f') || s.includes('girl') || s.includes('female')) return 'female';
  return 'male';
}

function normalizePhoneList(raw) {
  const txt = String(raw || '').trim();
  if (!txt) return '';
  return txt
    .split(/[,;/]+/)
    .map(part => {
      const cleaned = part.replace(/[^\d+]/g, '');
      // If Excel stripped leading 0 from a 9-digit Sri Lankan mobile (e.g. 776056202 -> 0776056202)
      if (/^7\d{8}$/.test(cleaned)) return `0${cleaned}`;
      return part.trim();
    })
    .filter(Boolean)
    .join(', ');
}

function normalizeDob(raw) {
  const txt = String(raw || '').trim();
  if (!txt) return { dob: '', ageCategory: '' };
  let iso = '';
  let birthYear = 0;
  // DD/MM/YYYY or D/M/YYYY
  const dmy = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/.exec(txt);
  if (dmy) {
    const dd = dmy[1].padStart(2, '0');
    const mm = dmy[2].padStart(2, '0');
    let yyyy = Number(dmy[3]);
    if (yyyy < 100) yyyy += yyyy > 30 ? 1900 : 2000;
    if (Number(mm) >= 1 && Number(mm) <= 12 && Number(dd) >= 1 && Number(dd) <= 31) {
      iso = `${yyyy}-${mm}-${dd}`;
      birthYear = yyyy;
    }
  } else {
    const ymd = /^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/.exec(txt);
    if (ymd) {
      birthYear = Number(ymd[1]);
      iso = `${ymd[1]}-${ymd[2].padStart(2, '0')}-${ymd[3].padStart(2, '0')}`;
    } else if (/^\d{5}$/.test(txt)) {
      // Excel serial date fallback
      const serial = Number(txt);
      const dt = new Date(Math.round((serial - 25569) * 86400 * 1000));
      if (!isNaN(dt.getTime())) {
        birthYear = dt.getUTCFullYear();
        iso = dt.toISOString().slice(0, 10);
      }
    }
  }
  let derivedCat = '';
  if (birthYear > 1995) {
    const age = new Date().getFullYear() - birthYear;
    if (age <= 7) derivedCat = 'U8';
    else if (age <= 9) derivedCat = 'U10';
    else if (age <= 11) derivedCat = 'U12';
    else if (age <= 13) derivedCat = 'U14';
    else if (age <= 15) derivedCat = 'U16';
    else if (age <= 18) derivedCat = 'U18';
    else derivedCat = 'Open';
  }
  return { dob: iso || txt, ageCategory: derivedCat };
}

function mapSpreadsheetRow(row) {
  const name = pickField(row, ['name with initials', 'student name', 'full name', 'name', 'player name', 'player', 'student']);
  const emailRaw = pickField(row, ['email for system access', 'system access', 'gmail', 'portal email', 'student email', 'email address', 'email', 'e mail']);
  const emailMatch = String(emailRaw || '').match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const email = (emailMatch ? emailMatch[0] : String(emailRaw || '').trim()).toLowerCase();
  const phoneRaw = pickField(row, ['whats app number', 'whatsapp number', 'whats app', 'whatsapp', 'contact number', 'phone number', 'mobile', 'phone', 'contact', 'tel', 'parent phone']);
  const phone = normalizePhoneList(phoneRaw);
  const primaryPhone = phone.split(',')[0]?.trim() || phone;
  const parentName = pickField(row, ['parent name', 'guardian', 'father', 'mother', 'parent']);
  const school = pickField(row, ['school name', 'school', 'college', 'institution']);
  const dobRaw = pickField(row, ['date of birth', 'dob', 'birth date', 'birthday']);
  const dobInfo = normalizeDob(dobRaw);
  const explicitCat = pickField(row, ['age category', 'category', 'age group', 'age', 'group']);
  const ageCategory = explicitCat ? normalizeAgeCategory(explicitCat) : (dobInfo.ageCategory || 'U12');
  const batch = pickField(row, ['batch', 'level', 'class']) || 'Beginner / Foundation';
  const gender = normalizeGender(pickField(row, ['gender', 'sex']));
  const monthlyFeeRaw = pickField(row, ['monthly fee', 'fee', 'fees', 'amount']);
  const monthlyFee = Number(String(monthlyFeeRaw || '').replace(/[^\d.]/g, '')) || 0;
  const fideId = pickField(row, ['fide id', 'fide']);
  const ratingRaw = pickField(row, ['fide rating', 'rating', 'elo']);
  const rating = Number(String(ratingRaw || '').replace(/[^\d]/g, '')) || 1200;

  return {
    selected: Boolean(name),
    name,
    email,
    phone,
    primaryPhone,
    parentName,
    school,
    dob: dobInfo.dob,
    ageCategory,
    batch,
    gender,
    monthlyFee,
    fideId,
    rating
  };
}

export function openStudentExcelImportModal(store, { defaultBranchId = '', onImported = null } = {}) {
  if (typeof document === 'undefined' || !store) return;
  document.getElementById('ncu-excel-import-modal')?.remove();

  const allBranches = (Array.isArray(store.branches) ? store.branches : []).filter(Boolean);
  const allowedBranches = (typeof store.isBranchAdmin === 'function' && store.isBranchAdmin() && typeof store.getAllowedBranchIds === 'function')
    ? allBranches.filter(b => store.getAllowedBranchIds().includes(String(b.id)))
    : allBranches;

  let targetBranchId = (defaultBranchId && allowedBranches.some(b => String(b.id) === String(defaultBranchId)))
    ? String(defaultBranchId)
    : (allowedBranches[0]?.id || '');

  const initBranch = allowedBranches.find(b => String(b.id) === String(targetBranchId));
  let parsedRows = [];
  let grantEmailAccess = true;
  let defaultBatch = 'Beginner / Foundation';
  let defaultFee = Number(initBranch?.defaultStudentFeeLkr) > 0 ? Number(initBranch.defaultStudentFeeLkr) : 4500;
  let defaultFeeStatus = 'Due'; // 'Due' | 'Paid' | 'Free'
  let saveBranchDefaultFee = true;
  let importing = false;
  let fileName = '';

  const modal = document.createElement('div');
  modal.id = 'ncu-excel-import-modal';
  modal.style.cssText = 'position:fixed;inset:0;z-index:10100;background:rgba(2,6,23,0.78);backdrop-filter:blur(7px);display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box;font-family:Inter,system-ui,sans-serif;';

  const render = () => {
    const selectedCount = parsedRows.filter(r => r.selected && r.name).length;
    const emailCount = parsedRows.filter(r => r.selected && r.name && r.email && r.email.includes('@')).length;
    const curBranch = allowedBranches.find(b => String(b.id) === String(targetBranchId));

    modal.innerHTML = `
      <div style="width:100%;max-width:980px;max-height:92vh;background:var(--ds-surface,#0f172a);color:var(--ds-text,#f8fafc);border:1px solid var(--ds-border,rgba(148,163,184,0.28));border-radius:18px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 28px 70px rgba(0,0,0,0.6);">
        <!-- Header -->
        <div style="padding:16px 20px;border-bottom:1px solid var(--ds-border,rgba(148,163,184,0.18));display:flex;justify-content:space-between;align-items:center;gap:12px;background:linear-gradient(135deg,rgba(15,23,42,0.95),rgba(6,95,70,0.85));color:#fff;">
          <div>
            <div style="font-size:10.5px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#6ee7b7;">Excel / CSV Auto-Fill Student Importer</div>
            <h2 style="margin:2px 0 0;font-size:18px;font-weight:900;color:#fff;">📊 Bulk Add Students from Excel Sheet</h2>
          </div>
          <button type="button" id="exi-close" style="width:32px;height:32px;border-radius:9px;border:1px solid rgba(255,255,255,0.24);background:rgba(255,255,255,0.08);color:#fff;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;">${Icon('x', { size: 15 })}</button>
        </div>

        <!-- Body -->
        <div style="flex:1;overflow-y:auto;padding:16px 20px;display:flex;flex-direction:column;gap:14px;">
          <!-- Step 1: Select Branch & Upload Excel -->
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;padding:14px;border-radius:14px;background:var(--ds-surface-2,rgba(255,255,255,0.04));border:1px solid var(--ds-border);">
            <div>
              <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">1. Target Branch *</label>
              <select id="exi-branch" class="ds-select">
                ${allowedBranches.map(b => `<option value="${escapeHtml(b.id)}" ${String(targetBranchId) === String(b.id) ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Default Batch (if blank in Excel)</label>
              <input id="exi-batch" class="ds-input" value="${escapeHtml(defaultBatch)}" placeholder="Beginner / Foundation" />
            </div>
            <div>
              <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Default Payment / Monthly Fee (LKR) *</label>
              <input id="exi-fee" type="number" min="0" step="100" class="ds-input ds-num" value="${defaultFeeStatus === 'Free' ? 0 : defaultFee}" ${defaultFeeStatus === 'Free' ? 'disabled' : ''} placeholder="e.g. 1500 or 4500" />
            </div>
            <div>
              <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Default Payment Status</label>
              <select id="exi-fee-status" class="ds-select">
                <option value="Due" ${defaultFeeStatus === 'Due' ? 'selected' : ''}>Due (Monthly Fee Pending)</option>
                <option value="Paid" ${defaultFeeStatus === 'Paid' ? 'selected' : ''}>Paid (Mark Current Month Paid)</option>
                <option value="Free" ${defaultFeeStatus === 'Free' ? 'selected' : ''}>NCU CHILDS (Free / Rs. 0)</option>
              </select>
            </div>
          </div>

          <label style="display:flex;align-items:center;gap:8px;padding:8px 12px;border-radius:10px;background:var(--ds-surface-2,rgba(255,255,255,0.04));border:1px solid var(--ds-border);cursor:pointer;font-size:12.5px;font-weight:600;color:var(--ds-text);">
            <input type="checkbox" id="exi-save-branch-fee" ${saveBranchDefaultFee ? 'checked' : ''} style="width:15px;height:15px;" />
            <span>Save <strong>Rs. ${(defaultFeeStatus === 'Free' ? 0 : defaultFee).toLocaleString()}</strong> as the default Monthly Student Fee in <strong>${escapeHtml(curBranch?.name || 'this branch')}</strong> settings</span>
          </label>

          <!-- Upload Dropzone & Template Download -->
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:14px 16px;border-radius:14px;border:1.5px dashed rgba(16,185,129,0.55);background:rgba(16,185,129,0.07);">
            <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
              <label class="ds-btn ds-btn-primary ds-btn-sm" style="cursor:pointer;background:#059669;border-color:#059669;">
                ${Icon('upload', { size: 14 })}<span>2. Upload Excel (.xlsx / .xls / .csv)</span>
                <input type="file" id="exi-file" accept=".xlsx,.xls,.csv" style="display:none;" />
              </label>
              <span style="font-size:12.5px;font-weight:700;color:var(--ds-text);">
                ${fileName ? `✅ Loaded: ${escapeHtml(fileName)} (${parsedRows.length} rows)` : 'Columns auto-detected: Name with Initials, Email for System Access, DOB, What\'s App Number, School Name, Fee, FIDE ID'}
              </span>
            </div>
            <button type="button" id="exi-dl-template" class="ds-btn ds-btn-secondary ds-btn-sm">
              ${Icon('download', { size: 13 })}<span>Download Sample Excel (.xlsx)</span>
            </button>
          </div>

          <!-- Email Portal Access Toggle -->
          <label style="display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:12px;background:rgba(37,99,235,0.1);border:1px solid rgba(59,130,246,0.32);cursor:pointer;font-size:13px;font-weight:700;color:var(--ds-text);">
            <input type="checkbox" id="exi-grant-email" ${grantEmailAccess ? 'checked' : ''} style="width:16px;height:16px;" />
            <span>Automatically enable <strong>Google / Gmail Student Portal Access</strong> for all rows containing an Email (${emailCount} ready)</span>
          </label>

          <!-- Preview Table -->
          ${parsedRows.length > 0 ? `
            <div style="border:1px solid var(--ds-border);border-radius:12px;overflow:auto;max-height:330px;">
              <table style="width:100%;border-collapse:collapse;font-size:12px;">
                <thead style="position:sticky;top:0;background:var(--ds-surface-2,#1e293b);z-index:2;">
                  <tr>
                    <th style="padding:8px;text-align:center;"><input type="checkbox" id="exi-check-all" ${selectedCount === parsedRows.length ? 'checked' : ''} /></th>
                    <th style="padding:8px;text-align:left;">Student Name *</th>
                    <th style="padding:8px;text-align:left;">Email (System Access)</th>
                    <th style="padding:8px;text-align:left;">Contact / WhatsApp</th>
                    <th style="padding:8px;text-align:left;">School Name</th>
                    <th style="padding:8px;text-align:left;">DOB</th>
                    <th style="padding:8px;text-align:left;">Cat.</th>
                    <th style="padding:8px;text-align:right;">Fee</th>
                  </tr>
                </thead>
                <tbody>
                  ${parsedRows.map((r, i) => `
                    <tr style="border-top:1px solid var(--ds-border);">
                      <td style="padding:6px 8px;text-align:center;"><input type="checkbox" class="exi-row-cb" data-idx="${i}" ${r.selected ? 'checked' : ''} /></td>
                      <td style="padding:6px 8px;font-weight:700;">${escapeHtml(r.name || '—')}</td>
                      <td style="padding:6px 8px;color:${r.email ? '#38bdf8' : 'var(--ds-text-muted)'};">${escapeHtml(r.email || 'No email')}</td>
                      <td style="padding:6px 8px;">${escapeHtml(r.phone || '—')}</td>
                      <td style="padding:6px 8px;">${escapeHtml(r.school || '—')}</td>
                      <td style="padding:6px 8px;white-space:nowrap;">${escapeHtml(r.dob || '—')}</td>
                      <td style="padding:6px 8px;">${escapeHtml(r.ageCategory)}</td>
                      <td style="padding:6px 8px;text-align:right;">${defaultFeeStatus === 'Free' ? 'NCU CHILDS' : (r.monthlyFee > 0 ? r.monthlyFee : defaultFee)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : `
            <div style="padding:28px;text-align:center;border:1px dashed var(--ds-border);border-radius:14px;color:var(--ds-text-muted);font-size:13px;">
              Upload your Excel spreadsheet (<strong>.xlsx</strong>, <strong>.xls</strong>, or <strong>.csv</strong>) above to preview and auto-fill all students into <strong>${escapeHtml(curBranch?.name || 'your branch')}</strong>.
            </div>
          `}
        </div>

        <!-- Footer -->
        <div style="padding:12px 20px;border-top:1px solid var(--ds-border);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <div class="ds-caption">
            Target Branch: <strong style="color:var(--ds-text);">${escapeHtml(curBranch?.name || 'None')}</strong> · Students will also auto-seat in the 3D Palace!
          </div>
          <div style="display:flex;gap:8px;">
            <button type="button" id="exi-cancel" class="ds-btn ds-btn-secondary ds-btn-sm">Cancel</button>
            <button type="button" id="exi-import-btn" class="ds-btn ds-btn-primary ds-btn-sm" style="background:#059669;border-color:#059669;font-weight:800;" ${selectedCount === 0 || importing ? 'disabled' : ''}>
              ${importing ? 'Importing Students...' : `✅ Import ${selectedCount} Student${selectedCount === 1 ? '' : 's'} & Grant Access`}
            </button>
          </div>
        </div>
      </div>
    `;

    modal.querySelector('#exi-close').onclick = () => modal.remove();
    modal.querySelector('#exi-cancel').onclick = () => modal.remove();
    modal.querySelector('#exi-branch')?.addEventListener('change', (e) => {
      targetBranchId = e.target.value;
      const bObj = allowedBranches.find(b => String(b.id) === String(targetBranchId));
      if (bObj && Number(bObj.defaultStudentFeeLkr) > 0) defaultFee = Number(bObj.defaultStudentFeeLkr);
      render();
    });
    modal.querySelector('#exi-batch')?.addEventListener('change', (e) => { defaultBatch = e.target.value; render(); });
    modal.querySelector('#exi-fee')?.addEventListener('change', (e) => { defaultFee = Math.max(0, Number(e.target.value) || 0); render(); });
    modal.querySelector('#exi-fee-status')?.addEventListener('change', (e) => { defaultFeeStatus = e.target.value || 'Due'; render(); });
    modal.querySelector('#exi-save-branch-fee')?.addEventListener('change', (e) => { saveBranchDefaultFee = e.target.checked; render(); });
    modal.querySelector('#exi-grant-email')?.addEventListener('change', (e) => { grantEmailAccess = e.target.checked; render(); });

    modal.querySelector('#exi-check-all')?.addEventListener('change', (e) => {
      parsedRows.forEach(r => { r.selected = e.target.checked; });
      render();
    });
    modal.querySelectorAll('.exi-row-cb').forEach(cb => {
      cb.addEventListener('change', () => {
        const idx = Number(cb.dataset.idx);
        if (parsedRows[idx]) parsedRows[idx].selected = cb.checked;
        render();
      });
    });

    // Download sample Excel .xlsx template
    modal.querySelector('#exi-dl-template')?.addEventListener('click', async () => {
      try {
        const XLSX = await import('xlsx');
        const sample = [
          {
            'Student Name': 'M. Luqman',
            'Gmail': 'luqman.student@gmail.com',
            'Phone / WhatsApp': '0771234567',
            'Parent Name': 'M. Ibrahim',
            'School': 'Al Ashraq National School',
            'Age Category': 'U12',
            'Batch': 'Beginner / Foundation',
            'Gender': 'Male',
            'Monthly Fee': 1500,
            'FIDE ID': '',
            'FIDE Rating': 1200
          },
          {
            'Student Name': 'F. Zainab',
            'Gmail': 'zainab.chess@gmail.com',
            'Phone / WhatsApp': '0779876543',
            'Parent Name': 'A. Hakeem',
            'School': 'Nintavur Girls School',
            'Age Category': 'U10',
            'Batch': 'Intermediate',
            'Gender': 'Female',
            'Monthly Fee': 1500,
            'FIDE ID': '',
            'FIDE Rating': 1200
          }
        ];
        const ws = XLSX.utils.json_to_sheet(sample);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Students');
        XLSX.writeFile(wb, 'NCU_Student_Import_Template.xlsx');
        showToast('Sample Excel template downloaded!', 'success');
      } catch (err) {
        showToast('Could not generate Excel template.', 'error');
      }
    });

    // Upload & parse Excel / CSV file
    modal.querySelector('#exi-file')?.addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        const XLSX = await import('xlsx');
        const buf = await f.arrayBuffer();
        const wb = XLSX.read(buf, { type: 'array' });
        const sheetName = wb.SheetNames[0];
        const jsonRows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '', raw: false });
        parsedRows = jsonRows.map(mapSpreadsheetRow).filter(r => r.name);
        fileName = f.name;
        if (!parsedRows.length) {
          showToast('No student rows with a Name column were found in that file.', 'warning');
        } else {
          showToast(`Auto-filled ${parsedRows.length} student(s) from ${f.name}!`, 'success');
        }
        render();
      } catch (err) {
        console.error('[ExcelImport] parse error:', err);
        showToast('Could not read Excel/CSV file. Please check the file format.', 'error');
      }
    });

    // Perform Bulk Import + D1 Gmail Portal Access Provisioning
    modal.querySelector('#exi-import-btn')?.addEventListener('click', async () => {
      const toImport = parsedRows.filter(r => r.selected && r.name);
      if (!toImport.length || importing) return;
      const br = allowedBranches.find(b => String(b.id) === String(targetBranchId));
      if (!br) return showToast('Please select a target branch.', 'warning');

      importing = true;
      render();

      const appliedBranchFee = defaultFeeStatus === 'Free' ? 0 : Math.max(0, Number(defaultFee) || 0);
      if (saveBranchDefaultFee && appliedBranchFee > 0 && typeof store.saveBranch === 'function') {
        store.saveBranch({ ...br, defaultStudentFeeLkr: appliedBranchFee });
      }

      let addedCount = 0;
      let emailsGranted = 0;
      const curMonth = new Date().toISOString().slice(0, 7);

      for (const row of toImport) {
        const stuFee = defaultFeeStatus === 'Free'
          ? 0
          : (row.monthlyFee > 0 ? row.monthlyFee : appliedBranchFee);
        const saved = store.saveStudent?.({
          name: row.name,
          email: row.email || '',
          portalEmail: row.email || '',
          phone: row.phone || row.primaryPhone || '',
          whatsappPhone: row.primaryPhone || row.phone || '',
          parentPhone: row.phone || row.primaryPhone || '',
          parentName: row.parentName || '',
          school: row.school || '',
          dob: row.dob || '',
          ageCategory: row.ageCategory || 'U12',
          batch: row.batch || defaultBatch || 'Beginner / Foundation',
          gender: row.gender || 'male',
          monthlyFee: stuFee,
          feeStatus: defaultFeeStatus,
          fideId: row.fideId || '',
          rating: row.rating || 1200,
          branchId: br.id,
          branchName: br.name,
          status: 'Active'
        });

        if (saved) {
          addedCount++;
          if (defaultFeeStatus === 'Paid' && typeof store.setStudentMonthlyFeeStatus === 'function') {
            try {
              store.setStudentMonthlyFeeStatus(saved.id, 'Paid', {
                month: curMonth,
                amount: stuFee,
                method: 'Cash',
                note: `Excel Import (${br.name})`
              });
            } catch (_) {}
          }
          if (grantEmailAccess && row.email && row.email.includes('@')) {
            try {
              await cloudflareUpsertUser({
                email: row.email,
                name: row.name,
                role: 'student',
                allow_google: true,
                active: true,
                studentId: saved.id,
                allowedPages: ['student_portal', 'palace_3d', 'ncu_history', 'ncu_coaches', 'ncu_shopping', 'feedback_chat'],
                explicitPermissions: true
              });
              emailsGranted++;
            } catch (_) {
              // Auto-provisioning in /api/auth/google also picks up registered student emails on first sign-in!
            }
          }
        }
      }

      importing = false;
      showToast(`✅ Imported ${addedCount} students into ${br.name}${emailsGranted > 0 ? ` (${emailsGranted} Gmail logins enabled)` : ''}!`, 'success');
      modal.remove();
      if (typeof onImported === 'function') onImported(addedCount);
    });
  };

  modal.addEventListener('click', (e) => {
    if (e.target === modal && !importing) modal.remove();
  });

  document.body.appendChild(modal);
  render();
}
