// ==========================================================================
// NINTAVUR CHESS UNION — DUPLICATE STUDENT MERGE MODAL (Field-by-Field)
// ==========================================================================
import { escapeHtml, showToast } from '../utils/helpers.js';
import { Icon, bindSafeBackdropClose } from '../utils/uiSystem.js';
import { getStudentBranchIds } from '../utils/academyMetrics.js';

const MERGE_FIELDS = [
  { key: 'name', label: 'Full Name' },
  { key: 'phone', label: 'Phone Number' },
  { key: 'whatsappPhone', label: 'WhatsApp Number' },
  { key: 'parentName', label: 'Parent / Guardian' },
  { key: 'email', label: 'Email / Portal Login' },
  { key: 'school', label: 'School' },
  { key: 'address', label: 'Address' },
  { key: 'age', label: 'Age' },
  { key: 'ageCategory', label: 'Age Category' },
  { key: 'fideId', label: 'FIDE ID' },
  { key: 'rating', label: 'NCU / Chess Rating' },
  { key: 'monthlyFee', label: 'Monthly Fee (Home)' },
  { key: 'hoursPerDay', label: 'Hours / Day' },
  { key: 'enrolledDate', label: 'Enrolled Date' },
  { key: 'batch', label: 'Batch / Level' },
  { key: 'photoUrl', label: 'Profile Photo', isPhoto: true }
];

function normName(v) {
  return String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function normPhone(v) {
  const d = String(v || '').replace(/\D/g, '');
  return d.length >= 7 ? d.slice(-9) : '';
}

function detectDuplicatePairs(students = []) {
  const pairs = [];
  const seen = new Set();
  for (let i = 0; i < students.length; i++) {
    const a = students[i];
    if (!a?.id) continue;
    const na = normName(a.name);
    const pa = normPhone(a.phone || a.whatsappPhone || a.parentPhone);
    for (let j = i + 1; j < students.length; j++) {
      const b = students[j];
      if (!b?.id) continue;
      const nb = normName(b.name);
      const pb = normPhone(b.phone || b.whatsappPhone || b.parentPhone);
      const nameMatch = na.length >= 4 && na === nb;
      const phoneMatch = pa.length >= 7 && pa === pb;
      if (!nameMatch && !phoneMatch) continue;
      const key = `${a.id}|${b.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      pairs.push({
        a,
        b,
        reason: nameMatch && phoneMatch ? 'Same name & phone' : (nameMatch ? 'Same name' : 'Same phone')
      });
      if (pairs.length >= 12) return pairs;
    }
  }
  return pairs;
}

export function openMergeStudentsModal(store, options = {}) {
  document.getElementById('NCU-merge-students-modal')?.remove();
  const students = (Array.isArray(store.customers) ? store.customers : [])
    .filter(s => s && s.id)
    .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
  const branchNameMap = new Map((Array.isArray(store.branches) ? store.branches : []).map(b => [String(b.id), b.name]));

  if (students.length < 2) {
    showToast('Need at least two students to merge duplicates.', 'warning');
    return;
  }

  let primaryId = options.primaryId && students.some(s => String(s.id) === String(options.primaryId))
    ? String(options.primaryId)
    : '';
  let duplicateId = options.duplicateId && students.some(s => String(s.id) === String(options.duplicateId))
    ? String(options.duplicateId)
    : '';

  const suggestions = detectDuplicatePairs(students);
  const modal = document.createElement('div');
  modal.id = 'NCU-merge-students-modal';
  modal.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(2,6,23,0.72);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:14px;';
  document.body.appendChild(modal);

  const fmtVal = (s, field) => {
    const v = s?.[field.key];
    if (field.isPhoto) return v ? '<span class="ds-badge success" style="font-size:10px;">Has photo</span>' : '<span class="ds-caption">No photo</span>';
    if (v === undefined || v === null || v === '') return '<span class="ds-caption">—</span>';
    return escapeHtml(String(v));
  };

  const branchesText = (s) => {
    const ids = getStudentBranchIds(s);
    if (!ids.length) return s?.branchName || 'Unassigned';
    return ids.map(id => branchNameMap.get(id) || s?.branchName || id).join(', ');
  };

  const render = () => {
    const pStu = students.find(s => String(s.id) === primaryId) || null;
    const dStu = students.find(s => String(s.id) === duplicateId) || null;
    const canCompare = Boolean(pStu && dStu && String(pStu.id) !== String(dStu.id));

    modal.innerHTML = `
      <div class="ds-card" role="dialog" aria-modal="true" aria-label="Merge Duplicate Students" style="width:100%;max-width:720px;max-height:90vh;display:flex;flex-direction:column;overflow:hidden;padding:0;border-radius:18px;box-shadow:0 24px 64px rgba(0,0,0,0.45);">
        <div style="padding:16px 20px;border-bottom:1px solid var(--ds-border);display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <div>
            <h3 style="margin:0;font-size:16.5px;font-weight:800;color:var(--ds-text);">Merge Duplicate Students</h3>
            <p class="ds-caption" style="margin:2px 0 0;">Keep the <strong>Real Student</strong>, tick which fields to copy from the <strong>Duplicate</strong>, and safely combine branches, attendance &amp; payments.</p>
          </div>
          <button type="button" id="mg-close" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('x', { size: 15 })}</button>
        </div>

        <div style="padding:16px 20px;overflow-y:auto;display:flex;flex-direction:column;gap:14px;flex:1;">
          ${suggestions.length > 0 ? `
            <div style="padding:10px 12px;border-radius:12px;background:rgba(245,158,11,0.09);border:1px solid rgba(245,158,11,0.32);">
              <div style="font-size:11.5px;font-weight:800;color:#b45309;margin-bottom:6px;">Possible Duplicate Pairs Detected (${suggestions.length})</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${suggestions.map((pair, idx) => `
                  <button type="button" class="mg-suggest-btn ds-btn ds-btn-secondary ds-btn-sm" data-idx="${idx}" style="font-size:11px;height:28px;border-color:rgba(245,158,11,0.4);">
                    ${escapeHtml(pair.a.name)} ↔ ${escapeHtml(pair.b.name)} <span class="ds-caption">(${escapeHtml(pair.reason)})</span>
                  </button>
                `).join('')}
              </div>
            </div>
          ` : ''}

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;">
            <div style="padding:10px 12px;border-radius:12px;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.32);">
              <label class="ds-caption" style="display:block;font-weight:800;color:#059669;margin-bottom:5px;">1. Real Student (Keep)</label>
              <select id="mg-primary-sel" class="ds-select" style="width:100%;font-size:12.5px;">
                <option value="">Choose real student...</option>
                ${students.map(s => `<option value="${escapeHtml(s.id)}" ${String(s.id) === primaryId ? 'selected' : ''}>${escapeHtml(s.name)} (${escapeHtml(s.studentNo || 'NCU')} · ${escapeHtml(s.branchName || '—')})</option>`).join('')}
              </select>
            </div>
            <div style="padding:10px 12px;border-radius:12px;background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.32);">
              <label class="ds-caption" style="display:block;font-weight:800;color:#dc2626;margin-bottom:5px;">2. Duplicate Copy (Merge &amp; Archive)</label>
              <select id="mg-dup-sel" class="ds-select" style="width:100%;font-size:12.5px;">
                <option value="">Choose duplicate copy...</option>
                ${students.filter(s => String(s.id) !== primaryId).map(s => `<option value="${escapeHtml(s.id)}" ${String(s.id) === duplicateId ? 'selected' : ''}>${escapeHtml(s.name)} (${escapeHtml(s.studentNo || 'NCU')} · ${escapeHtml(s.branchName || '—')})</option>`).join('')}
              </select>
            </div>
          </div>

          ${canCompare ? `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="ds-caption" style="font-weight:700;">Tick any field to copy from <strong>Duplicate</strong> into <strong>Real Student</strong>:</span>
              <button type="button" id="mg-swap-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="height:28px;font-size:11px;">⇄ Swap Real / Copy</button>
            </div>
            <div class="ds-table-wrap" style="overflow-x:auto;border:1px solid var(--ds-border);border-radius:12px;">
              <table class="ds-table" style="font-size:12px;margin:0;">
                <thead>
                  <tr>
                    <th>Field</th>
                    <th>Real (${escapeHtml(pStu.studentNo || 'Keep')})</th>
                    <th>Copy (${escapeHtml(dStu.studentNo || 'Archive')})</th>
                    <th style="text-align:center;">Use Copy?</th>
                  </tr>
                </thead>
                <tbody>
                  ${MERGE_FIELDS.map(f => {
                    const pVal = pStu[f.key];
                    const dVal = dStu[f.key];
                    const hasDupVal = dVal !== undefined && dVal !== null && dVal !== '';
                    const isBlankPrimary = pVal === undefined || pVal === null || pVal === '';
                    const autoCheck = hasDupVal && isBlankPrimary;
                    return `
                      <tr>
                        <td style="font-weight:700;white-space:nowrap;">${escapeHtml(f.label)}</td>
                        <td>${fmtVal(pStu, f)}</td>
                        <td>${fmtVal(dStu, f)}</td>
                        <td style="text-align:center;">
                          <input type="checkbox" class="mg-field-chk" data-field="${escapeHtml(f.key)}" ${autoCheck ? 'checked' : ''} ${hasDupVal ? '' : 'disabled'} style="width:16px;height:16px;cursor:pointer;" />
                        </td>
                      </tr>
                    `;
                  }).join('')}
                  <tr>
                    <td style="font-weight:700;">Branches</td>
                    <td>${escapeHtml(branchesText(pStu))}</td>
                    <td>${escapeHtml(branchesText(dStu))}</td>
                    <td style="text-align:center;"><span class="ds-badge success" style="font-size:10px;">Combined</span></td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;padding:12px;border-radius:12px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
              <label style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600;cursor:pointer;"><input type="checkbox" id="mg-opt-branches" checked /><span>Combine branch enrollments (keep separate fees)</span></label>
              <label style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600;cursor:pointer;"><input type="checkbox" id="mg-opt-attendance" checked /><span>Merge attendance &amp; class records</span></label>
              <label style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600;cursor:pointer;"><input type="checkbox" id="mg-opt-payments" checked /><span>Merge fee payments &amp; invoices</span></label>
              <label style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600;cursor:pointer;"><input type="checkbox" id="mg-opt-achievements" checked /><span>Merge tournaments &amp; achievements</span></label>
            </div>
          ` : `
            <div style="padding:26px;text-align:center;color:var(--ds-text-muted);border:1px dashed var(--ds-border);border-radius:12px;font-size:12.5px;">
              Select a <strong>Real Student</strong> and a <strong>Duplicate Copy</strong> above (or click a suggested pair) to compare fields before merging.
            </div>
          `}
        </div>

        <div style="padding:14px 20px;border-top:1px solid var(--ds-border);display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" id="mg-cancel" class="ds-btn ds-btn-secondary ds-btn-sm">Cancel</button>
          <button type="button" id="mg-confirm-btn" class="ds-btn ds-btn-primary ds-btn-sm" ${canCompare ? '' : 'disabled'} style="font-weight:800;">
            ${Icon('check', { size: 14 })}<span>Merge Selected Data into Real Student</span>
          </button>
        </div>
      </div>
    `;

    const close = () => modal.remove();
    modal.querySelector('#mg-close').onclick = close;
    modal.querySelector('#mg-cancel').onclick = close;
    bindSafeBackdropClose(modal, close);

    modal.querySelector('#mg-primary-sel')?.addEventListener('change', (e) => {
      primaryId = e.target.value;
      if (duplicateId === primaryId) duplicateId = '';
      render();
    });
    modal.querySelector('#mg-dup-sel')?.addEventListener('change', (e) => {
      duplicateId = e.target.value;
      render();
    });
    modal.querySelector('#mg-swap-btn')?.addEventListener('click', () => {
      const tmp = primaryId;
      primaryId = duplicateId;
      duplicateId = tmp;
      render();
    });
    modal.querySelectorAll('.mg-suggest-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const pair = suggestions[Number(btn.dataset.idx)];
        if (!pair) return;
        primaryId = String(pair.a.id);
        duplicateId = String(pair.b.id);
        render();
      });
    });
    modal.querySelector('#mg-confirm-btn')?.addEventListener('click', () => {
      if (!canCompare) return;
      if (!confirm(`Merge "${dStu.name}" into "${pStu.name}"?\n\n"${pStu.name}" will be kept with all selected fields, branches, attendance & payments. "${dStu.name}" will be archived.`)) return;
      const fieldSelections = {};
      modal.querySelectorAll('.mg-field-chk').forEach(chk => {
        if (chk.checked && chk.dataset.field) fieldSelections[chk.dataset.field] = true;
      });
      const mergeOptions = {
        branches: Boolean(modal.querySelector('#mg-opt-branches')?.checked),
        attendance: Boolean(modal.querySelector('#mg-opt-attendance')?.checked),
        payments: Boolean(modal.querySelector('#mg-opt-payments')?.checked),
        achievements: Boolean(modal.querySelector('#mg-opt-achievements')?.checked)
      };
      const result = store.mergeDuplicateStudents?.(primaryId, duplicateId, fieldSelections, mergeOptions);
      if (!result) {
        return showToast('Only Super Admin can merge duplicate students.', 'error');
      }
      showToast(`Merged "${dStu.name}" into "${result.name}" safely!`, 'success');
      close();
      if (typeof options.onMerged === 'function') options.onMerged(result);
    });
  };

  render();
}
