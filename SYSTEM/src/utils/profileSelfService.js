// ==========================================================================
// NINTAVUR CHESS UNION — SELF-SERVICE PROFILE, PHOTO UPLOAD & NAME REQUESTS
// Shared across Coach Portal, Student Portal, Notification Bell & Admin Review
// ==========================================================================
import { escapeHtml, showToast } from './helpers.js';
import { Icon, bindSafeBackdropClose } from './uiSystem.js';

/**
 * Compresses an uploaded image file to a square-friendly WebP/JPEG data URL
 * so profile pictures sync reliably via IndexedDB and Cloudflare D1.
 */
export function compressProfilePhotoFile(file, maxSize = 420, quality = 0.84) {
  return new Promise((resolve, reject) => {
    if (!file || !String(file.type || '').startsWith('image/')) {
      reject(new Error('Please select a valid image file (JPG, PNG, or WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
      img.onload = () => {
        try {
          const scale = Math.min(1, maxSize / Math.max(img.width || 1, img.height || 1));
          const w = Math.max(1, Math.round((img.width || maxSize) * scale));
          const h = Math.max(1, Math.round((img.height || maxSize) * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          let out = canvas.toDataURL('image/webp', quality);
          if (!out.startsWith('data:image/webp') || out.length > 480000) {
            out = canvas.toDataURL('image/jpeg', 0.82);
          }
          resolve(out);
        } catch (err) {
          reject(err);
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function getInitials(name = '') {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'NC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const PROFILE_FIELD_SCHEMAS = {
  coach: [
    { key: 'phone', label: 'Phone Number', type: 'text', placeholder: 'e.g., 0771234567' },
    { key: 'whatsapp', label: 'WhatsApp Number', type: 'text', placeholder: 'e.g., +94771234567' },
    { key: 'fideTitle', label: 'FIDE Title', type: 'text', placeholder: 'e.g., FI (FIDE Instructor) / FM' },
    { key: 'fideId', label: 'FIDE ID', type: 'text', placeholder: 'Official FIDE ID' },
    { key: 'fideRating', label: 'FIDE Rating (ELO)', type: 'number', placeholder: '2050' },
    { key: 'experienceYears', label: 'Coaching Experience (Years)', type: 'number', placeholder: '5' },
    { key: 'specialization', label: 'Teaches / Curriculum', type: 'text', span: 2, placeholder: 'Openings, Endgames, Tactical Calculation...' },
    { key: 'qualifications', label: 'Certifications & Titles', type: 'text', span: 2, placeholder: 'FIDE Instructor, National Arbiter, SL Chess Federation...' },
    { key: 'availability', label: 'Teaching Availability / Days', type: 'text', span: 2, placeholder: 'Weekends 9 AM – 5 PM, Tue/Thu Evenings...' },
    { key: 'address', label: 'City / Address', type: 'text', span: 2, placeholder: 'Nintavur, Ampara District' },
    { key: 'bio', label: 'Coach Bio / About Me', type: 'textarea', span: 2, placeholder: 'Short biography, achievements, and coaching philosophy...' }
  ],
  student: [
    { key: 'phone', label: 'Student Phone', type: 'text', placeholder: 'e.g., 0771234567' },
    { key: 'whatsappPhone', label: 'WhatsApp Number', type: 'text', placeholder: 'e.g., +94771234567' },
    { key: 'parentName', label: 'Parent / Guardian Name', type: 'text', placeholder: 'Parent or Guardian Full Name' },
    { key: 'parentPhone', label: 'Parent Contact Number', type: 'text', placeholder: 'Parent Mobile Number' },
    { key: 'school', label: 'School / Institution', type: 'text', placeholder: 'e.g., Al-Akeela / Ashraff MMV' },
    { key: 'dob', label: 'Date of Birth', type: 'date' },
    { key: 'age', label: 'Age', type: 'number', placeholder: '12' },
    {
      key: 'gender',
      label: 'Gender',
      type: 'select',
      options: ['Boy', 'Girl', 'Male', 'Female']
    },
    { key: 'fideId', label: 'FIDE ID (if registered)', type: 'text', span: 2, placeholder: 'Optional official FIDE ID' },
    { key: 'address', label: 'Home Address', type: 'text', span: 2, placeholder: 'Street, Village / City' },
    { key: 'bio', label: 'Player Goals / Bio', type: 'textarea', span: 2, placeholder: 'Chess goals, favorite openings, achievements...' }
  ]
};

/**
 * Opens modal for Coach or Student to submit a Name Change Request to Administration.
 */
export function openNameChangeRequestModal({ type = 'student', record, store, onSubmitted }) {
  if (!record) return;
  document.getElementById('ncu-name-req-modal')?.remove();

  const existingPending = (store?.profileChangeRequests || []).find(
    r => r && String(r.targetId) === String(record.id) && r.targetType === type && r.status === 'Pending'
  );

  const backdrop = document.createElement('div');
  backdrop.id = 'ncu-name-req-modal';
  backdrop.className = 'NCU-modal-backdrop';
  backdrop.style.cssText = 'position:fixed;inset:0;z-index:2600;background:rgba(15,23,42,0.72);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;';

  backdrop.innerHTML = `
    <div class="ds-card" role="dialog" aria-modal="true" aria-label="Request Name Change" style="width:100%;max-width:460px;padding:22px;max-height:92vh;overflow-y:auto;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;">
        <div>
          <h3 style="margin:0;font-size:17px;font-weight:800;color:var(--ds-text);">Request Name Change</h3>
          <p class="ds-caption" style="margin:2px 0 0;">Official name changes must be reviewed and approved by Admin.</p>
        </div>
        <button type="button" id="ncreq-close-btn" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('x', { size: 14 })}</button>
      </div>

      ${existingPending ? `
        <div style="padding:10px 12px;border-radius:10px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.4);color:var(--ds-text);font-size:12.5px;margin-bottom:12px;">
          <strong>Pending Request Already Sent:</strong> Requested rename to <strong>"${escapeHtml(existingPending.requestedName)}"</strong>. You may submit an updated request if needed.
        </div>
      ` : ''}

      <form id="ncreq-form" style="display:flex;flex-direction:column;gap:12px;">
        <div>
          <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Current Registered Name</label>
          <input type="text" class="ds-input" value="${escapeHtml(record.name || '')}" disabled style="opacity:0.75;cursor:not-allowed;" />
        </div>
        <div>
          <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Requested New Full Name *</label>
          <input type="text" id="ncreq-new-name" class="ds-input" placeholder="Enter your exact full name..." required minlength="2" maxlength="120" />
        </div>
        <div>
          <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Reason / Supporting Note</label>
          <textarea id="ncreq-reason" class="ds-input" rows="3" placeholder="e.g., Spelling correction, official FIDE/NIC spelling..." style="min-height:74px;padding-top:8px;"></textarea>
        </div>
        <div id="ncreq-err" style="display:none;font-size:12px;color:var(--ds-danger);font-weight:600;"></div>
        <div style="display:flex;justify-content:flex-end;gap:8px;padding-top:6px;">
          <button type="button" id="ncreq-cancel-btn" class="ds-btn ds-btn-secondary">Cancel</button>
          <button type="submit" id="ncreq-submit-btn" class="ds-btn ds-btn-primary">
            ${Icon('send', { size: 14 })}<span>Send Request to Admin</span>
          </button>
        </div>
      </form>
    </div>
  `;

  document.body.appendChild(backdrop);

  const closeModal = () => {
    document.removeEventListener('keydown', onEsc);
    backdrop.remove();
  };
  const onEsc = (e) => { if (e.key === 'Escape') closeModal(); };
  document.addEventListener('keydown', onEsc);
  bindSafeBackdropClose(backdrop, closeModal);
  backdrop.querySelector('#ncreq-close-btn')?.addEventListener('click', closeModal);
  backdrop.querySelector('#ncreq-cancel-btn')?.addEventListener('click', closeModal);

  backdrop.querySelector('#ncreq-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = backdrop.querySelector('#ncreq-err');
    const submitBtn = backdrop.querySelector('#ncreq-submit-btn');
    const newName = String(backdrop.querySelector('#ncreq-new-name')?.value || '').trim();
    const reason = String(backdrop.querySelector('#ncreq-reason')?.value || '').trim();

    if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }
    if (newName.length < 2) {
      if (errEl) { errEl.textContent = 'Please enter at least 2 characters for the requested name.'; errEl.style.display = 'block'; }
      return;
    }
    if (newName.toLowerCase() === String(record.name || '').trim().toLowerCase()) {
      if (errEl) { errEl.textContent = 'Requested name matches your current name.'; errEl.style.display = 'block'; }
      return;
    }

    try {
      if (submitBtn) submitBtn.disabled = true;
      await store.submitNameChangeRequest({
        targetType: type,
        targetId: record.id,
        currentName: record.name || '',
        requestedName: newName,
        reason
      });
      closeModal();
      showToast('Name change request sent to Administration for review.', 'success');
      if (typeof onSubmitted === 'function') onSubmitted();
    } catch (err) {
      if (submitBtn) submitBtn.disabled = false;
      if (errEl) {
        errEl.textContent = err.message || 'Failed to send name change request.';
        errEl.style.display = 'block';
      }
    }
  });
}

/**
 * Opens unified self-service Edit Profile modal (Photo upload + allowed profile fields + Name Request link).
 */
export function openPortalEditProfileModal({ type = 'student', record, store, onSaved }) {
  if (!record) return;
  document.getElementById('ncu-self-edit-modal')?.remove();

  const schema = PROFILE_FIELD_SCHEMAS[type === 'coach' ? 'coach' : 'student'];
  let draftPhotoUrl = String(record.photoUrl || record.photo || '');
  const pendingReq = (store?.profileChangeRequests || []).find(
    r => r && String(r.targetId) === String(record.id) && r.targetType === type && r.status === 'Pending'
  );

  const backdrop = document.createElement('div');
  backdrop.id = 'ncu-self-edit-modal';
  backdrop.className = 'NCU-modal-backdrop';
  backdrop.style.cssText = 'position:fixed;inset:0;z-index:2500;background:rgba(15,23,42,0.72);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;';

  const renderFieldHtml = (f) => {
    const rawVal = record[f.key] ?? '';
    const spanStyle = f.span === 2 ? 'grid-column:span 2;' : '';
    if (f.type === 'textarea') {
      return `
        <div style="${spanStyle}">
          <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">${escapeHtml(f.label)}</label>
          <textarea class="ds-input ncu-pe-field" data-key="${escapeHtml(f.key)}" rows="3" placeholder="${escapeHtml(f.placeholder || '')}" style="min-height:76px;padding-top:8px;">${escapeHtml(String(rawVal))}</textarea>
        </div>
      `;
    }
    if (f.type === 'select') {
      return `
        <div style="${spanStyle}">
          <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">${escapeHtml(f.label)}</label>
          <select class="ds-select ncu-pe-field" data-key="${escapeHtml(f.key)}">
            ${(f.options || []).map(opt => `<option value="${escapeHtml(opt)}" ${String(rawVal) === opt ? 'selected' : ''}>${escapeHtml(opt)}</option>`).join('')}
          </select>
        </div>
      `;
    }
    return `
      <div style="${spanStyle}">
        <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">${escapeHtml(f.label)}</label>
        <input type="${escapeHtml(f.type || 'text')}" class="ds-input ncu-pe-field" data-key="${escapeHtml(f.key)}" value="${escapeHtml(String(rawVal))}" placeholder="${escapeHtml(f.placeholder || '')}" />
      </div>
    `;
  };

  backdrop.innerHTML = `
    <div class="ds-card" role="dialog" aria-modal="true" aria-label="Edit My Profile" style="width:100%;max-width:620px;padding:22px;max-height:92vh;overflow-y:auto;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding-bottom:12px;border-bottom:1px solid var(--ds-border);margin-bottom:16px;">
        <div>
          <h3 style="margin:0;font-size:18px;font-weight:800;color:var(--ds-text);">Edit ${type === 'coach' ? 'Coach' : 'Student'} Profile</h3>
          <p class="ds-caption" style="margin:2px 0 0;">Upload your profile photo and keep your details up to date.</p>
        </div>
        <button type="button" id="ncu-pe-close" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('x', { size: 14 })}</button>
      </div>

      <form id="ncu-pe-form" style="display:flex;flex-direction:column;gap:16px;">
        <!-- Profile Picture Upload -->
        <div style="display:flex;align-items:center;gap:16px;padding:14px;border-radius:14px;background:var(--ds-surface-2);border:1px solid var(--ds-border);flex-wrap:wrap;">
          <div id="ncu-pe-avatar-box" style="width:82px;height:82px;border-radius:16px;overflow:hidden;border:2px solid var(--ds-accent);background:linear-gradient(135deg,#0f172a,#1e3a8a);display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            ${draftPhotoUrl
              ? `<img src="${escapeHtml(draftPhotoUrl)}" alt="Profile preview" style="width:100%;height:100%;object-fit:cover;" />`
              : `<span style="font-size:24px;font-weight:900;color:#fff;">${escapeHtml(getInitials(record.name))}</span>`
            }
          </div>
          <div style="flex:1;min-width:180px;">
            <div style="font-size:13.5px;font-weight:800;color:var(--ds-text);">Profile Picture</div>
            <div class="ds-caption" style="margin:2px 0 8px;">JPG, PNG, or WebP. Automatically optimized for fast loading.</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <label for="ncu-pe-photo-input" class="ds-btn ds-btn-primary ds-btn-sm" style="cursor:pointer;">
                ${Icon('plus', { size: 13 })}<span>Upload Photo</span>
              </label>
              <input id="ncu-pe-photo-input" type="file" accept="image/*" style="display:none;" />
              <button type="button" id="ncu-pe-photo-remove" class="ds-btn ds-btn-secondary ds-btn-sm" ${!draftPhotoUrl ? 'style="display:none;"' : ''}>Remove</button>
            </div>
          </div>
        </div>

        <!-- Locked Name + Request Name Change to Admin -->
        <div style="padding:12px 14px;border-radius:12px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <div style="flex:1;min-width:190px;">
              <label class="ds-caption" style="display:flex;align-items:center;gap:5px;font-weight:700;margin-bottom:4px;">
                ${Icon('lock', { size: 12 })}<span>Full Name (Locked — Admin Approval Required)</span>
              </label>
              <input type="text" class="ds-input" value="${escapeHtml(record.name || '')}" disabled style="opacity:0.8;cursor:not-allowed;font-weight:700;" />
            </div>
            <button type="button" id="ncu-pe-open-namereq" class="ds-btn ds-btn-secondary ds-btn-sm" style="margin-top:16px;">
              ${Icon('send', { size: 13 })}<span>Request Name Change</span>
            </button>
          </div>
          ${pendingReq ? `
            <div style="margin-top:8px;font-size:12px;font-weight:700;color:#d97706;">
              Pending Admin Review: Requested rename to "${escapeHtml(pendingReq.requestedName)}"
            </div>
          ` : ''}
        </div>

        <!-- Editable Profile Fields -->
        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;">
          ${schema.map(renderFieldHtml).join('')}
        </div>

        <div id="ncu-pe-err" style="display:none;font-size:12px;color:var(--ds-danger);font-weight:600;"></div>

        <div style="display:flex;justify-content:flex-end;gap:8px;padding-top:10px;border-top:1px solid var(--ds-border);">
          <button type="button" id="ncu-pe-cancel" class="ds-btn ds-btn-secondary">Cancel</button>
          <button type="submit" id="ncu-pe-save" class="ds-btn ds-btn-primary">
            ${Icon('check', { size: 14 })}<span>Save Profile Changes</span>
          </button>
        </div>
      </form>
    </div>
  `;

  document.body.appendChild(backdrop);

  const closeModal = () => {
    document.removeEventListener('keydown', onEsc);
    backdrop.remove();
  };
  const onEsc = (e) => { if (e.key === 'Escape') closeModal(); };
  document.addEventListener('keydown', onEsc);
  bindSafeBackdropClose(backdrop, closeModal);

  backdrop.querySelector('#ncu-pe-close')?.addEventListener('click', closeModal);
  backdrop.querySelector('#ncu-pe-cancel')?.addEventListener('click', closeModal);

  const refreshAvatarPreview = () => {
    const box = backdrop.querySelector('#ncu-pe-avatar-box');
    const rmBtn = backdrop.querySelector('#ncu-pe-photo-remove');
    if (box) {
      box.innerHTML = draftPhotoUrl
        ? `<img src="${escapeHtml(draftPhotoUrl)}" alt="Profile preview" style="width:100%;height:100%;object-fit:cover;" />`
        : `<span style="font-size:24px;font-weight:900;color:#fff;">${escapeHtml(getInitials(record.name))}</span>`;
    }
    if (rmBtn) rmBtn.style.display = draftPhotoUrl ? 'inline-flex' : 'none';
  };

  backdrop.querySelector('#ncu-pe-photo-input')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      draftPhotoUrl = await compressProfilePhotoFile(file);
      refreshAvatarPreview();
      showToast('Photo ready — click Save Profile Changes to apply.', 'info');
    } catch (err) {
      showToast(err.message || 'Could not process image.', 'error');
    }
  });

  backdrop.querySelector('#ncu-pe-photo-remove')?.addEventListener('click', () => {
    draftPhotoUrl = '';
    refreshAvatarPreview();
  });

  backdrop.querySelector('#ncu-pe-open-namereq')?.addEventListener('click', () => {
    closeModal();
    openNameChangeRequestModal({ type, record, store, onSubmitted: onSaved });
  });

  backdrop.querySelector('#ncu-pe-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const saveBtn = backdrop.querySelector('#ncu-pe-save');
    const errEl = backdrop.querySelector('#ncu-pe-err');
    if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }

    const updates = { photoUrl: draftPhotoUrl, photo: draftPhotoUrl };
    backdrop.querySelectorAll('.ncu-pe-field').forEach(el => {
      const k = el.dataset.key;
      if (k) updates[k] = el.value;
    });

    try {
      if (saveBtn) saveBtn.disabled = true;
      await store.updateOwnPortalProfile(type, record.id, updates);
      closeModal();
      showToast('Your profile has been updated!', 'success');
      if (typeof onSaved === 'function') onSaved();
    } catch (err) {
      if (saveBtn) saveBtn.disabled = false;
      if (errEl) {
        errEl.textContent = err.message || 'Could not save profile changes.';
        errEl.style.display = 'block';
      }
    }
  });
}

/**
 * Shared Admin Banner & Handler to Review Pending Name Change Requests
 * Used in Students Directory, Branches & Coaches, and Notification Bell.
 */
export function renderAdminNameRequestsBannerHtml(requests = [], targetFilter = 'ALL') {
  const pending = (Array.isArray(requests) ? requests : []).filter(r =>
    r && r.status === 'Pending' && (targetFilter === 'ALL' || r.targetType === targetFilter)
  );
  if (pending.length === 0) return '';

  return `
    <section class="ds-card" style="padding:14px 16px;margin-bottom:14px;border:1.5px solid rgba(245,158,11,0.5);background:linear-gradient(135deg,rgba(245,158,11,0.08),rgba(37,99,235,0.05));">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="ds-icon-chip warning" style="width:30px;height:30px;border-radius:8px;">${Icon('bell', { size: 15 })}</span>
          <div>
            <div style="font-size:13.5px;font-weight:800;color:var(--ds-text);">Pending Name Change Requests (${pending.length})</div>
            <div class="ds-caption">Review &amp; approve official name change requests sent by ${targetFilter === 'coach' ? 'Coaches' : targetFilter === 'student' ? 'Students' : 'Students & Coaches'}</div>
          </div>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${pending.map(req => `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;background:var(--ds-surface);border:1px solid var(--ds-border);flex-wrap:wrap;">
            <div style="min-width:0;flex:1;">
              <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
                <span class="ds-badge ${req.targetType === 'coach' ? 'warning' : 'primary'}" style="font-size:10px;text-transform:uppercase;">${escapeHtml(req.targetType || 'student')}</span>
                <span style="font-size:12.5px;color:var(--ds-text-muted);text-decoration:line-through;">${escapeHtml(req.currentName)}</span>
                <span style="font-size:12px;color:var(--ds-text-muted);">&rarr;</span>
                <strong style="font-size:13.5px;color:var(--ds-text);">${escapeHtml(req.requestedName)}</strong>
              </div>
              <div class="ds-caption" style="margin-top:3px;">
                ${req.requesterEmail ? `${escapeHtml(req.requesterEmail)} · ` : ''}${req.reason ? `Reason: "${escapeHtml(req.reason)}"` : 'No reason specified'}
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px;">
              <button type="button" class="ncu-ncreq-approve ds-btn ds-btn-primary ds-btn-sm" data-req-id="${escapeHtml(req.id)}" style="background:#059669;border-color:#059669;">
                ${Icon('check', { size: 13 })}<span>Approve &amp; Rename</span>
              </button>
              <button type="button" class="ncu-ncreq-reject ds-btn ds-btn-secondary ds-btn-sm" data-req-id="${escapeHtml(req.id)}" style="color:#dc2626;">
                ${Icon('x', { size: 13 })}<span>Reject</span>
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    </section>
  `;
}

export function bindAdminNameRequestsHandlers(rootEl, store, onDone) {
  if (!rootEl || !store) return;
  rootEl.querySelectorAll('.ncu-ncreq-approve').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.dataset.reqId;
      const updated = store.reviewNameChangeRequest?.(id, 'Approved');
      if (updated) {
        showToast(`Approved rename to "${updated.requestedName}".`, 'success');
        if (typeof onDone === 'function') onDone();
      }
    });
  });
  rootEl.querySelectorAll('.ncu-ncreq-reject').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.dataset.reqId;
      const updated = store.reviewNameChangeRequest?.(id, 'Rejected');
      if (updated) {
        showToast(`Rejected name change request for "${updated.currentName}".`, 'info');
        if (typeof onDone === 'function') onDone();
      }
    });
  });
}
