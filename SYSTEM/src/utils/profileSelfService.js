// ==========================================================================
// NINTAVUR CHESS UNION — SELF-SERVICE PROFILE, PHOTO UPLOAD & NAME REQUESTS
// Shared across Coach Portal, Student Portal, Notification Bell & Admin Review
// ==========================================================================
import { escapeHtml, showToast } from './helpers.js';
import { Icon, bindSafeBackdropClose } from './uiSystem.js';
import { openChangePasswordModal } from '../components/ChangePasswordModal.js';

export const PORTAL_HERO_GRADIENTS = [
  { id: 'midnight', label: 'Midnight Navy', c1: '#090e1a', c2: '#101e36', css: 'linear-gradient(135deg, #090e1a 0%, #101e36 55%, #0c172b 100%)' },
  { id: 'emerald', label: 'Emerald Knight', c1: '#07131f', c2: '#065f46', css: 'linear-gradient(135deg, #07131f 0%, #065f46 55%, #064e3b 100%)' },
  { id: 'obsidian', label: 'Obsidian Noir', c1: '#09090b', c2: '#27272a', css: 'linear-gradient(135deg, #09090b 0%, #18181b 55%, #27272a 100%)' },
  { id: 'sapphire', label: 'Royal Sapphire', c1: '#0f172a', c2: '#1d4ed8', css: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 55%, #1d4ed8 100%)' },
  { id: 'violet', label: 'Grandmaster Violet', c1: '#1e1038', c2: '#6d28d9', css: 'linear-gradient(135deg, #1e1038 0%, #4c1d95 55%, #6d28d9 100%)' },
  { id: 'crimson', label: 'Crimson Rook', c1: '#230910', c2: '#9f1239', css: 'linear-gradient(135deg, #230910 0%, #881337 55%, #9f1239 100%)' },
  { id: 'amber', label: 'Gold Championship', c1: '#1c1208', c2: '#92400e', css: 'linear-gradient(135deg, #1c1208 0%, #78350f 55%, #92400e 100%)' },
  { id: 'ocean', label: 'Deep Teal', c1: '#06202a', c2: '#0e7490', css: 'linear-gradient(135deg, #06202a 0%, #164e63 55%, #0e7490 100%)' }
];

export function getPortalHeroGradient(type = 'student', record = null) {
  const defaultCss = type === 'coach' ? PORTAL_HERO_GRADIENTS[0].css : PORTAL_HERO_GRADIENTS[1].css;
  const fromRec = String(record?.heroGradient || '').trim();
  if (fromRec) return fromRec;
  try {
    if (record?.id) {
      const saved = localStorage.getItem(`ncu__portal_grad_${type}_${record.id}`);
      if (saved) return saved;
    }
  } catch (_) {}
  return defaultCss;
}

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

/**
 * Interactive Crop & Fit modal for Student and Coach profile pictures.
 * Supports mouse/touch drag, Zoom (0.4x Fit All -> 3.0x Crop), Fit/Fill presets, and 90° rotation.
 */
export function openProfilePhotoCropModal(file, { title = 'Crop & Fit Profile Photo', maxSize = 420 } = {}) {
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
        document.getElementById('ncu-photo-crop-modal')?.remove();

        const viewSize = 240;
        let rotDeg = 0;
        let zoom = 1;
        let offsetX = 0;
        let offsetY = 0;

        const getBaseScale = (mode = 'cover') => {
          const rotated = (rotDeg % 180) !== 0;
          const iw = rotated ? (img.naturalHeight || img.height) : (img.naturalWidth || img.width);
          const ih = rotated ? (img.naturalWidth || img.width) : (img.naturalHeight || img.height);
          if (!iw || !ih) return 1;
          return mode === 'contain'
            ? Math.min(viewSize / iw, viewSize / ih)
            : Math.max(viewSize / iw, viewSize / ih);
        };

        const backdrop = document.createElement('div');
        backdrop.id = 'ncu-photo-crop-modal';
        backdrop.style.cssText = 'position:fixed;inset:0;z-index:999999;background:rgba(2,6,23,0.78);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:14px;';
        backdrop.innerHTML = `
          <div class="ds-card" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}" style="width:100%;max-width:390px;padding:18px;border-radius:18px;display:flex;flex-direction:column;gap:12px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div>
                <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">${escapeHtml(title)}</h3>
                <p class="ds-caption" style="margin:2px 0 0;">Drag to reposition · Zoom to crop or fit</p>
              </div>
              <button type="button" id="ncu-crop-close" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('x', { size: 14 })}</button>
            </div>

            <div style="display:flex;justify-content:center;">
              <div id="ncu-crop-stage" style="position:relative;width:${viewSize}px;height:${viewSize}px;border-radius:16px;overflow:hidden;border:2px solid var(--ds-accent);background:#0f172a;cursor:grab;touch-action:none;user-select:none;">
                <canvas id="ncu-crop-canvas" width="${viewSize}" height="${viewSize}" style="display:block;width:100%;height:100%;pointer-events:none;"></canvas>
                <div style="position:absolute;inset:0;pointer-events:none;border-radius:14px;box-shadow:inset 0 0 0 1px rgba(255,255,255,0.22);"></div>
                <div style="position:absolute;inset:12px;pointer-events:none;border-radius:999px;border:1.5px dashed rgba(255,255,255,0.42);"></div>
              </div>
            </div>

            <div style="display:flex;align-items:center;gap:8px;">
              <span class="ds-caption" style="font-weight:700;min-width:38px;">Zoom</span>
              <input id="ncu-crop-zoom" type="range" min="0.45" max="3" step="0.02" value="1" style="flex:1;accent-color:var(--ds-accent);" />
              <span id="ncu-crop-zoom-val" class="ds-caption ds-num" style="min-width:36px;text-align:right;font-weight:700;">1.0x</span>
            </div>

            <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;">
              <button type="button" id="ncu-crop-fit" class="ds-btn ds-btn-secondary ds-btn-sm">Fit Whole Image</button>
              <button type="button" id="ncu-crop-fill" class="ds-btn ds-btn-secondary ds-btn-sm">Fill Frame</button>
              <button type="button" id="ncu-crop-rot" class="ds-btn ds-btn-secondary ds-btn-sm">Rotate 90°</button>
            </div>

            <div style="display:flex;justify-content:flex-end;gap:8px;padding-top:6px;border-top:1px solid var(--ds-border);">
              <button type="button" id="ncu-crop-cancel" class="ds-btn ds-btn-secondary ds-btn-sm">Cancel</button>
              <button type="button" id="ncu-crop-apply" class="ds-btn ds-btn-primary ds-btn-sm">${Icon('check', { size: 14 })}<span>Apply Photo</span></button>
            </div>
          </div>
        `;
        document.body.appendChild(backdrop);

        const stage = backdrop.querySelector('#ncu-crop-stage');
        const previewCanvas = backdrop.querySelector('#ncu-crop-canvas');
        const zoomInput = backdrop.querySelector('#ncu-crop-zoom');
        const zoomLbl = backdrop.querySelector('#ncu-crop-zoom-val');

        const drawToCanvas = (canvas, size) => {
          const ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, size, size);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, size, size);
          const ratio = size / viewSize;
          const coverScale = getBaseScale('cover');
          const effScale = coverScale * zoom * ratio;

          ctx.save();
          ctx.translate((size / 2) + offsetX * ratio, (size / 2) + offsetY * ratio);
          ctx.rotate((rotDeg * Math.PI) / 180);
          ctx.scale(effScale, effScale);
          const iw = img.naturalWidth || img.width;
          const ih = img.naturalHeight || img.height;
          ctx.drawImage(img, -iw / 2, -ih / 2, iw, ih);
          ctx.restore();
        };

        const redraw = () => {
          drawToCanvas(previewCanvas, viewSize);
          if (zoomLbl) zoomLbl.textContent = `${zoom.toFixed(1)}x`;
          if (zoomInput && Number(zoomInput.value) !== zoom) zoomInput.value = String(zoom);
        };
        redraw();

        let dragging = false;
        let lastX = 0;
        let lastY = 0;
        stage?.addEventListener('pointerdown', (ev) => {
          dragging = true;
          lastX = ev.clientX;
          lastY = ev.clientY;
          stage.style.cursor = 'grabbing';
          try { stage.setPointerCapture(ev.pointerId); } catch (_) {}
        });
        stage?.addEventListener('pointermove', (ev) => {
          if (!dragging) return;
          offsetX += (ev.clientX - lastX);
          offsetY += (ev.clientY - lastY);
          lastX = ev.clientX;
          lastY = ev.clientY;
          redraw();
        });
        const stopDrag = () => {
          dragging = false;
          if (stage) stage.style.cursor = 'grab';
        };
        stage?.addEventListener('pointerup', stopDrag);
        stage?.addEventListener('pointercancel', stopDrag);

        zoomInput?.addEventListener('input', (ev) => {
          zoom = Math.max(0.45, Math.min(3, Number(ev.target.value) || 1));
          redraw();
        });
        backdrop.querySelector('#ncu-crop-fit')?.addEventListener('click', () => {
          const cover = getBaseScale('cover') || 1;
          const contain = getBaseScale('contain') || 1;
          zoom = Math.max(0.45, Math.min(1, Number((contain / cover).toFixed(2))));
          offsetX = 0;
          offsetY = 0;
          redraw();
        });
        backdrop.querySelector('#ncu-crop-fill')?.addEventListener('click', () => {
          zoom = 1;
          offsetX = 0;
          offsetY = 0;
          redraw();
        });
        backdrop.querySelector('#ncu-crop-rot')?.addEventListener('click', () => {
          rotDeg = (rotDeg + 90) % 360;
          offsetX = 0;
          offsetY = 0;
          redraw();
        });

        const cleanup = () => {
          document.removeEventListener('keydown', onEsc);
          backdrop.remove();
        };
        const cancel = () => {
          cleanup();
          reject(new Error('CANCELLED'));
        };
        const onEsc = (ev) => { if (ev.key === 'Escape') cancel(); };
        document.addEventListener('keydown', onEsc);
        backdrop.addEventListener('click', (ev) => { if (ev.target === backdrop) cancel(); });
        backdrop.querySelector('#ncu-crop-close')?.addEventListener('click', cancel);
        backdrop.querySelector('#ncu-crop-cancel')?.addEventListener('click', cancel);

        backdrop.querySelector('#ncu-crop-apply')?.addEventListener('click', () => {
          try {
            const outCanvas = document.createElement('canvas');
            outCanvas.width = maxSize;
            outCanvas.height = maxSize;
            drawToCanvas(outCanvas, maxSize);
            let out = outCanvas.toDataURL('image/webp', 0.88);
            if (!out.startsWith('data:image/webp') || out.length > 480000) {
              out = outCanvas.toDataURL('image/jpeg', 0.85);
            }
            cleanup();
            resolve(out);
          } catch (err) {
            cleanup();
            reject(err);
          }
        });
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
 * Opens modal for Coach to add Bank Account for the first time OR request a Bank Account change via Admin Approval.
 */
export function openBankAccountModal({ coach, store, onDone }) {
  if (!coach) return;
  document.getElementById('ncu-bank-acct-modal')?.remove();

  const hasSavedBank = Boolean(String(coach.bankAccountNumber || '').trim());
  const existingPending = (store?.profileChangeRequests || []).find(
    r => r && r.requestKind === 'bank_account' && String(r.targetId) === String(coach.id) && r.status === 'Pending'
  );
  const currentSummary = hasSavedBank
    ? `${coach.bankName || 'Bank'}${coach.bankBranch ? ` (${coach.bankBranch})` : ''} · ${coach.bankAccountNumber}`
    : '';

  const backdrop = document.createElement('div');
  backdrop.id = 'ncu-bank-acct-modal';
  backdrop.className = 'NCU-modal-backdrop';
  backdrop.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,0.72);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;';

  const SL_BANKS = [
    'Bank of Ceylon (BOC)',
    'Commercial Bank of Ceylon',
    'Hatton National Bank (HNB)',
    "People's Bank",
    'Sampath Bank',
    'Seylan Bank',
    'National Savings Bank (NSB)',
    'NDB Bank',
    'DFCC Bank',
    'Nations Trust Bank',
    'Amana Bank',
    'Pan Asia Bank'
  ];

  backdrop.innerHTML = `
    <div class="ds-card" role="dialog" aria-modal="true" aria-label="Coach Payout Bank Account" style="width:100%;max-width:480px;padding:22px;max-height:92vh;overflow-y:auto;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;">
        <div>
          <h3 style="margin:0;font-size:17px;font-weight:800;color:var(--ds-text);">
            ${hasSavedBank ? 'Request Bank Account Change' : 'Add Payout Bank Account (First-Time Setup)'}
          </h3>
          <p class="ds-caption" style="margin:2px 0 0;">
            ${hasSavedBank
              ? 'Your bank account is locked on file. Changes require Super Admin approval.'
              : 'You can enter your bank account details yourself for the first time. Future edits after saving require Admin approval.'}
          </p>
        </div>
        <button type="button" id="bk-close-btn" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('x', { size: 14 })}</button>
      </div>

      ${hasSavedBank ? `
        <div style="padding:10px 12px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);font-size:12.5px;margin-bottom:12px;">
          <div class="ds-caption" style="font-weight:700;">Current Saved Bank Account</div>
          <div style="font-weight:700;color:var(--ds-text);margin-top:2px;">${escapeHtml(coach.bankName || '')}${coach.bankBranch ? ` · ${escapeHtml(coach.bankBranch)}` : ''}</div>
          <div class="ds-num" style="font-weight:700;color:var(--ds-accent);margin-top:1px;">${escapeHtml(coach.bankAccountNumber || '')} · ${escapeHtml(coach.accountHolderName || coach.name || '')}</div>
        </div>
      ` : ''}

      ${existingPending ? `
        <div style="padding:10px 12px;border-radius:10px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.4);color:var(--ds-text);font-size:12.5px;margin-bottom:12px;">
          <strong>Pending Admin Approval:</strong> Requested update to <strong>"${escapeHtml(existingPending.requestedName)}"</strong>.
        </div>
      ` : ''}

      <form id="bk-form" style="display:flex;flex-direction:column;gap:12px;">
        <div>
          <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Bank Name *</label>
          <input type="text" id="bk-name" list="ncu-sl-banks-list" class="ds-input" value="${escapeHtml(hasSavedBank ? '' : (coach.bankName || ''))}" placeholder="e.g., Bank of Ceylon / Commercial Bank / Amana Bank" required />
          <datalist id="ncu-sl-banks-list">
            ${SL_BANKS.map(b => `<option value="${escapeHtml(b)}"></option>`).join('')}
          </datalist>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div>
            <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Bank Branch</label>
            <input type="text" id="bk-branch" class="ds-input" value="${escapeHtml(hasSavedBank ? '' : (coach.bankBranch || ''))}" placeholder="e.g., Nintavur / Kalmunai" />
          </div>
          <div>
            <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Account Number *</label>
            <input type="text" id="bk-acct-no" class="ds-input ds-num" value="${escapeHtml(hasSavedBank ? '' : (coach.bankAccountNumber || ''))}" placeholder="Enter account number" required minlength="4" maxlength="50" />
          </div>
        </div>
        <div>
          <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Account Holder Full Name *</label>
          <input type="text" id="bk-holder" class="ds-input" value="${escapeHtml(coach.accountHolderName || coach.name || '')}" placeholder="Name as shown on bank passbook" required />
        </div>
        ${hasSavedBank ? `
          <div>
            <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Reason for Bank Account Change *</label>
            <textarea id="bk-reason" class="ds-input" rows="2" placeholder="e.g., Switched salary account, corrected branch/number..." required style="min-height:66px;padding-top:8px;"></textarea>
          </div>
        ` : ''}
        <div id="bk-err" style="display:none;font-size:12px;color:var(--ds-danger);font-weight:600;"></div>
        <div style="display:flex;justify-content:flex-end;gap:8px;padding-top:6px;">
          <button type="button" id="bk-cancel-btn" class="ds-btn ds-btn-secondary">Cancel</button>
          <button type="submit" id="bk-submit-btn" class="ds-btn ds-btn-primary">
            ${Icon(hasSavedBank ? 'send' : 'check', { size: 14 })}<span>${hasSavedBank ? 'Send Request to Admin' : 'Save Bank Account'}</span>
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
  backdrop.querySelector('#bk-close-btn')?.addEventListener('click', closeModal);
  backdrop.querySelector('#bk-cancel-btn')?.addEventListener('click', closeModal);

  backdrop.querySelector('#bk-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = backdrop.querySelector('#bk-err');
    const submitBtn = backdrop.querySelector('#bk-submit-btn');
    const bankName = String(backdrop.querySelector('#bk-name')?.value || '').trim();
    const bankBranch = String(backdrop.querySelector('#bk-branch')?.value || '').trim();
    const bankAccountNumber = String(backdrop.querySelector('#bk-acct-no')?.value || '').trim();
    const accountHolderName = String(backdrop.querySelector('#bk-holder')?.value || '').trim();
    const reason = String(backdrop.querySelector('#bk-reason')?.value || '').trim();

    if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }
    if (!bankName || bankAccountNumber.length < 4) {
      if (errEl) { errEl.textContent = 'Please enter a valid Bank Name and Account Number.'; errEl.style.display = 'block'; }
      return;
    }

    try {
      if (submitBtn) submitBtn.disabled = true;
      if (hasSavedBank) {
        await store.submitBankAccountChangeRequest({
          targetId: coach.id,
          coachName: coach.name || '',
          currentBankSummary: currentSummary,
          bankName,
          bankBranch,
          accountHolderName,
          bankAccountNumber,
          reason
        });
        closeModal();
        showToast('Bank account change request sent to Super Admin for approval!', 'success');
      } else {
        await store.updateOwnPortalProfile('coach', coach.id, {
          bankName,
          bankBranch,
          accountHolderName: accountHolderName || coach.name || '',
          bankAccountNumber,
          bankUpdatedAt: new Date().toISOString()
        });
        closeModal();
        showToast('Bank account saved for salary payouts!', 'success');
      }
      if (typeof onDone === 'function') onDone();
    } catch (err) {
      if (submitBtn) submitBtn.disabled = false;
      if (errEl) {
        errEl.textContent = err.message || 'Could not save bank account details.';
        errEl.style.display = 'block';
      }
    }
  });
}

/**
 * Opens unified Portal Settings modal (Profile Photo, Contact Info, Hero Card Gradient, Name Change Request & Password).
 */
export function openPortalEditProfileModal({ type = 'student', record, store, onSaved }) {
  if (!record) return;
  document.getElementById('ncu-self-edit-modal')?.remove();

  const isCoach = type === 'coach';
  let draftPhotoUrl = String(record.photoUrl || record.photo || '');
  let draftGradient = getPortalHeroGradient(type, record);
  const pendingReq = (store?.profileChangeRequests || []).find(
    r => r && String(r.targetId) === String(record.id) && r.targetType === type && r.status === 'Pending'
  );
  const user = store?.currentUser || {};
  const waFieldKey = isCoach ? 'whatsapp' : 'whatsappPhone';

  const backdrop = document.createElement('div');
  backdrop.id = 'ncu-self-edit-modal';
  backdrop.className = 'NCU-modal-backdrop';
  backdrop.style.cssText = 'position:fixed;inset:0;z-index:3200;background:rgba(15,23,42,0.74);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;';

  backdrop.innerHTML = `
    <div class="ds-card" role="dialog" aria-modal="true" aria-label="Profile Settings" style="width:100%;max-width:540px;max-height:88dvh;padding:0;border-radius:20px;display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box;">
      <div style="flex-shrink:0;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid var(--ds-border);background:var(--ds-surface);">
        <div style="min-width:0;flex:1;">
          <h3 style="margin:0;font-size:17px;font-weight:800;color:var(--ds-text);">${isCoach ? 'Coach' : 'Student'} Profile Settings</h3>
          <p class="ds-caption" style="margin:2px 0 0;">Photo, contact details, card gradient &amp; name request.</p>
        </div>
        <button type="button" id="ncu-pe-close" class="ds-btn ds-btn-secondary" aria-label="Close Settings" style="flex-shrink:0;min-height:40px;padding:0 12px;border-radius:12px;display:inline-flex;align-items:center;gap:5px;font-weight:800;color:var(--ds-text);border:1.5px solid var(--ds-border-strong, var(--ds-border));background:var(--ds-surface-2);">
          ${Icon('x', { size: 16 })}<span>Close</span>
        </button>
      </div>

      <form id="ncu-pe-form" style="display:flex;flex-direction:column;flex:1 1 auto;min-height:0;overflow:hidden;">
        <div style="flex:1 1 auto;overflow-y:auto;padding:15px 16px;display:flex;flex-direction:column;gap:14px;-webkit-overflow-scrolling:touch;">
        <!-- 1. Profile Picture -->
        <div style="display:flex;align-items:center;gap:14px;padding:13px;border-radius:14px;background:var(--ds-surface-2);border:1px solid var(--ds-border);flex-wrap:wrap;">
          <div id="ncu-pe-avatar-box" style="width:76px;height:76px;border-radius:16px;overflow:hidden;border:2px solid var(--ds-accent);background:${escapeHtml(draftGradient)};display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            ${draftPhotoUrl
              ? `<img src="${escapeHtml(draftPhotoUrl)}" alt="Profile preview" style="width:100%;height:100%;object-fit:cover;" />`
              : `<span style="font-size:22px;font-weight:900;color:#fff;">${escapeHtml(getInitials(record.name))}</span>`
            }
          </div>
          <div style="flex:1;min-width:180px;">
            <div style="font-size:13.5px;font-weight:800;color:var(--ds-text);">Profile Photo</div>
            <div class="ds-caption" style="margin:2px 0 8px;">JPG, PNG, or WebP. Automatically optimized.</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <label for="ncu-pe-photo-input" class="ds-btn ds-btn-primary ds-btn-sm" style="cursor:pointer;">
                ${Icon('camera', { size: 13 })}<span>${draftPhotoUrl ? 'Change Photo' : 'Upload Photo'}</span>
              </label>
              <input id="ncu-pe-photo-input" type="file" accept="image/*" style="display:none;" />
              <button type="button" id="ncu-pe-photo-remove" class="ds-btn ds-btn-secondary ds-btn-sm" ${!draftPhotoUrl ? 'style="display:none;"' : ''}>Remove</button>
            </div>
          </div>
        </div>

        <!-- 2. Contact Information -->
        <div style="padding:13px;border-radius:14px;background:var(--ds-surface-2);border:1px solid var(--ds-border);display:flex;flex-direction:column;gap:10px;">
          <div style="font-size:13px;font-weight:800;color:var(--ds-text);display:flex;align-items:center;gap:6px;">
            ${Icon('phone', { size: 14 })}<span>Personal Contact Details</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;">
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Contact Phone</label>
              <input type="text" class="ds-input ncu-pe-field" data-key="phone" value="${escapeHtml(String(record.phone || ''))}" placeholder="e.g., 0771234567" />
            </div>
            <div>
              <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">WhatsApp Number</label>
              <input type="text" class="ds-input ncu-pe-field" data-key="${waFieldKey}" value="${escapeHtml(String(record[waFieldKey] || record.phone || ''))}" placeholder="e.g., +94771234567" />
            </div>
          </div>
          <div>
            <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Short Bio / Note</label>
            <textarea class="ds-input ncu-pe-field" data-key="bio" rows="2" placeholder="Optional chess goals or short note..." style="min-height:58px;padding-top:7px;">${escapeHtml(String(record.bio || ''))}</textarea>
          </div>
          ${isCoach ? `
            <div style="margin-top:4px;padding-top:12px;border-top:1px dashed var(--ds-border);display:flex;flex-direction:column;gap:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <span style="font-size:12.5px;font-weight:800;color:var(--ds-text);">Connected Chess Platform Profiles</span>
                <button type="button" id="ncu-pe-open-portfolio" class="ds-btn ds-btn-secondary ds-btn-sm" style="font-size:11.5px;padding:4px 10px;min-height:28px;">
                  ${Icon('award', { size: 13 })}<span>Edit Full Experience &amp; Tournaments →</span>
                </button>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">FIDE ID</label>
                  <input type="text" class="ds-input ncu-pe-field" data-key="fideId" value="${escapeHtml(String(record.fideId || ''))}" placeholder="e.g., 80808247" />
                </div>
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">FIDE Profile Link (optional)</label>
                  <input type="text" class="ds-input ncu-pe-field" data-key="fideProfileUrl" value="${escapeHtml(String(record.fideProfileUrl || ''))}" placeholder="ratings.fide.com/profile/..." />
                </div>
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Lichess Username / Link</label>
                  <input type="text" class="ds-input ncu-pe-field" data-key="lichessId" value="${escapeHtml(String(record.lichessId || ''))}" placeholder="e.g., grandmaster_lk" />
                </div>
                <div>
                  <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Chess.com Username / Link</label>
                  <input type="text" class="ds-input ncu-pe-field" data-key="chessComId" value="${escapeHtml(String(record.chessComId || ''))}" placeholder="e.g., player_lk" />
                </div>
              </div>
              <div>
                <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">FIDE Online Arena (FOA) Link</label>
                <input type="text" class="ds-input ncu-pe-field" data-key="foaUrl" value="${escapeHtml(String(record.foaUrl || ''))}" placeholder="https://chessarena.com/profile/..." />
              </div>
            </div>
          ` : ''}
        </div>

        <!-- 3. Hero Card Gradient Color -->
        <div style="padding:13px;border-radius:14px;background:var(--ds-surface-2);border:1px solid var(--ds-border);display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div style="font-size:13px;font-weight:800;color:var(--ds-text);display:flex;align-items:center;gap:6px;">
              ${Icon('sparkles', { size: 14 })}<span>Profile Card Gradient Colour</span>
            </div>
            <button type="button" id="ncu-pe-grad-reset" class="ds-btn ds-btn-ghost ds-btn-sm" style="font-size:11px;padding:2px 8px;min-height:24px;">Reset Default</button>
          </div>
          <div id="ncu-pe-grad-preview" style="height:40px;border-radius:11px;background:${escapeHtml(draftGradient)};border:1px solid rgba(255,255,255,0.22);display:flex;align-items:center;justify-content:space-between;padding:0 12px;color:#fff;font-size:12px;font-weight:800;">
            <span>${escapeHtml(record.name || 'Profile Card Preview')}</span>
            <span style="font-size:10px;opacity:0.85;">Live Preview</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;">
            ${PORTAL_HERO_GRADIENTS.map(g => `
              <button type="button" class="ncu-pe-grad-swatch" data-grad="${escapeHtml(g.css)}" data-c1="${g.c1}" data-c2="${g.c2}" title="${escapeHtml(g.label)}"
                style="height:32px;border-radius:9px;background:${escapeHtml(g.css)};border:${draftGradient === g.css ? '2.5px solid #22c55e' : '1px solid rgba(255,255,255,0.25)'};cursor:pointer;display:flex;align-items:flex-end;justify-content:flex-start;padding:4px 6px;color:#fff;font-size:9px;font-weight:700;text-shadow:0 1px 2px rgba(0,0,0,0.6);">
                <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(g.label.split(' ')[0])}</span>
              </button>
            `).join('')}
          </div>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:11.5px;color:var(--ds-text-muted);">
            <span style="font-weight:700;">Custom Gradient:</span>
            <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;">
              <span>Start</span>
              <input type="color" id="ncu-pe-c1" value="#090e1a" style="width:28px;height:24px;border:none;background:none;cursor:pointer;" />
            </label>
            <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;">
              <span>End</span>
              <input type="color" id="ncu-pe-c2" value="#1d4ed8" style="width:28px;height:24px;border:none;background:none;cursor:pointer;" />
            </label>
          </div>
        </div>

        <!-- 4. Request Name Change & Locked Details -->
        <div style="padding:12px 13px;border-radius:14px;background:var(--ds-surface-2);border:1px solid var(--ds-border);display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <div style="flex:1;min-width:180px;">
              <label class="ds-caption" style="display:flex;align-items:center;gap:5px;font-weight:700;margin-bottom:3px;">
                ${Icon('lock', { size: 12 })}<span>Full Name &amp; Branch (Admin-Managed)</span>
              </label>
              <div style="font-weight:700;font-size:13px;color:var(--ds-text);">${escapeHtml(record.name || '')} · ${escapeHtml(record.branchName || 'Academy')}</div>
            </div>
            <button type="button" id="ncu-pe-open-namereq" class="ds-btn ds-btn-secondary ds-btn-sm">
              ${Icon('send', { size: 13 })}<span>Request Name Change</span>
            </button>
          </div>
          ${pendingReq ? `
            <div style="font-size:11.5px;font-weight:700;color:#d97706;">
              Pending Admin Review: Requested rename to "${escapeHtml(pendingReq.requestedName)}"
            </div>
          ` : ''}
          ${!store?.viewAsPreview && user.authProvider === 'company' ? `
            <div style="padding-top:6px;border-top:1px dashed var(--ds-border);display:flex;justify-content:space-between;align-items:center;">
              <span class="ds-caption">Account Security</span>
              <button type="button" id="ncu-pe-open-pwd" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('lock', { size: 12 })}<span>Change Password</span></button>
            </div>
          ` : ''}
        </div>

        <div id="ncu-pe-err" style="display:none;font-size:12px;color:var(--ds-danger);font-weight:600;"></div>
        </div>

        <div style="flex-shrink:0;display:flex;justify-content:flex-end;gap:8px;padding:12px 16px;border-top:1px solid var(--ds-border);background:var(--ds-surface);">
          <button type="button" id="ncu-pe-cancel" class="ds-btn ds-btn-secondary" style="min-height:42px;padding:0 16px;font-weight:700;">Close</button>
          <button type="submit" id="ncu-pe-save" class="ds-btn ds-btn-primary" style="min-height:42px;padding:0 18px;font-weight:800;">
            ${Icon('check', { size: 14 })}<span>Save Settings</span>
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
      box.style.background = draftGradient;
      box.innerHTML = draftPhotoUrl
        ? `<img src="${escapeHtml(draftPhotoUrl)}" alt="Profile preview" style="width:100%;height:100%;object-fit:cover;" />`
        : `<span style="font-size:22px;font-weight:900;color:#fff;">${escapeHtml(getInitials(record.name))}</span>`;
    }
    if (rmBtn) rmBtn.style.display = draftPhotoUrl ? 'inline-flex' : 'none';
  };

  const applyGradientPreview = (css) => {
    draftGradient = css;
    const prev = backdrop.querySelector('#ncu-pe-grad-preview');
    if (prev) prev.style.background = css;
    const box = backdrop.querySelector('#ncu-pe-avatar-box');
    if (box) box.style.background = css;
    backdrop.querySelectorAll('.ncu-pe-grad-swatch').forEach(btn => {
      btn.style.border = btn.dataset.grad === css ? '2.5px solid #22c55e' : '1px solid rgba(255,255,255,0.25)';
    });
  };

  backdrop.querySelectorAll('.ncu-pe-grad-swatch').forEach(btn => {
    btn.addEventListener('click', () => {
      applyGradientPreview(btn.dataset.grad || PORTAL_HERO_GRADIENTS[0].css);
      const c1 = backdrop.querySelector('#ncu-pe-c1');
      const c2 = backdrop.querySelector('#ncu-pe-c2');
      if (c1 && btn.dataset.c1) c1.value = btn.dataset.c1;
      if (c2 && btn.dataset.c2) c2.value = btn.dataset.c2;
    });
  });

  const syncCustomGrad = () => {
    const c1 = backdrop.querySelector('#ncu-pe-c1')?.value || '#090e1a';
    const c2 = backdrop.querySelector('#ncu-pe-c2')?.value || '#1d4ed8';
    applyGradientPreview(`linear-gradient(135deg, ${c1} 0%, ${c2} 100%)`);
  };
  backdrop.querySelector('#ncu-pe-c1')?.addEventListener('input', syncCustomGrad);
  backdrop.querySelector('#ncu-pe-c2')?.addEventListener('input', syncCustomGrad);
  backdrop.querySelector('#ncu-pe-grad-reset')?.addEventListener('click', () => {
    const defCss = isCoach ? PORTAL_HERO_GRADIENTS[0].css : PORTAL_HERO_GRADIENTS[1].css;
    applyGradientPreview(defCss);
  });

  backdrop.querySelector('#ncu-pe-photo-input')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      draftPhotoUrl = await openProfilePhotoCropModal(file, {
        title: `Crop & Fit ${isCoach ? 'Coach' : 'Student'} Photo`
      });
      refreshAvatarPreview();
      showToast('Photo cropped & ready — click Save Settings to apply.', 'info');
    } catch (err) {
      if (err?.message !== 'CANCELLED') {
        showToast(err.message || 'Could not process image.', 'error');
      }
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
  backdrop.querySelector('#ncu-pe-open-pwd')?.addEventListener('click', () => {
    closeModal();
    openChangePasswordModal(store);
  });
  backdrop.querySelector('#ncu-pe-open-portfolio')?.addEventListener('click', async () => {
    closeModal();
    const { openCoachPortfolioEditorModal } = await import('../components/CoachPublicProfileModal.js');
    openCoachPortfolioEditorModal(record, store, onSaved);
  });

  backdrop.querySelector('#ncu-pe-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const saveBtn = backdrop.querySelector('#ncu-pe-save');
    const errEl = backdrop.querySelector('#ncu-pe-err');
    if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }

    const updates = {
      photoUrl: draftPhotoUrl,
      photo: draftPhotoUrl,
      heroGradient: draftGradient
    };
    backdrop.querySelectorAll('.ncu-pe-field').forEach(el => {
      const k = el.dataset.key;
      if (k) updates[k] = String(el.value || '').trim();
    });

    try {
      if (saveBtn) saveBtn.disabled = true;
      try {
        localStorage.setItem(`ncu__portal_grad_${type}_${record.id}`, draftGradient);
      } catch (_) {}
      await store.updateOwnPortalProfile(type, record.id, updates);
      closeModal();
      showToast('Profile settings saved!', 'success');
      if (typeof onSaved === 'function') onSaved();
    } catch (err) {
      if (saveBtn) saveBtn.disabled = false;
      if (errEl) {
        errEl.textContent = err.message || 'Could not save settings.';
        errEl.style.display = 'block';
      }
    }
  });
}

export function openPayoutProofLightbox(proofUrl, title = 'Salary Payout Proof') {
  if (!proofUrl) return;
  document.getElementById('ncu-proof-lightbox')?.remove();
  const backdrop = document.createElement('div');
  backdrop.id = 'ncu-proof-lightbox';
  backdrop.className = 'NCU-modal-backdrop';
  backdrop.style.cssText = 'position:fixed;inset:0;z-index:999999;background:rgba(2,6,23,0.84);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;';
  backdrop.innerHTML = `
    <div class="ds-card" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}" style="max-width:680px;width:100%;padding:18px;display:flex;flex-direction:column;gap:12px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
        <div>
          <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--ds-text);">${escapeHtml(title)}</h3>
          <p class="ds-caption" style="margin:2px 0 0;">Verified transfer slip / receipt attached by Admin</p>
        </div>
        <button type="button" id="ncu-proof-close" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('x', { size: 14 })}</button>
      </div>
      <div style="border-radius:12px;overflow:hidden;border:1px solid var(--ds-border);background:#0b0f17;display:flex;align-items:center;justify-content:center;max-height:70vh;">
        <img src="${escapeHtml(proofUrl)}" alt="${escapeHtml(title)}" style="max-width:100%;max-height:68vh;object-fit:contain;" />
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);
  const close = () => {
    document.removeEventListener('keydown', onEsc);
    backdrop.remove();
  };
  const onEsc = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onEsc);
  bindSafeBackdropClose(backdrop, close);
  backdrop.querySelector('#ncu-proof-close')?.addEventListener('click', close);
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
            <div style="font-size:13.5px;font-weight:800;color:var(--ds-text);">Pending Profile &amp; Bank Approval Requests (${pending.length})</div>
            <div class="ds-caption">Review &amp; approve name or bank account change requests sent by ${targetFilter === 'coach' ? 'Coaches' : targetFilter === 'student' ? 'Students' : 'Students & Coaches'}</div>
          </div>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${pending.map(req => {
          const isBankReq = req.requestKind === 'bank_account';
          return `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;background:var(--ds-surface);border:1px solid var(--ds-border);flex-wrap:wrap;">
            <div style="min-width:0;flex:1;">
              <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
                <span class="ds-badge ${req.targetType === 'coach' ? 'warning' : 'primary'}" style="font-size:10px;text-transform:uppercase;">${escapeHtml(req.targetType || 'student')}</span>
                ${isBankReq ? `<span class="ds-badge info" style="font-size:10px;text-transform:uppercase;">Bank Account</span>` : ''}
                <span style="font-size:12.5px;color:var(--ds-text-muted);${isBankReq ? '' : 'text-decoration:line-through;'}">${escapeHtml(req.currentName)}</span>
                <span style="font-size:12px;color:var(--ds-text-muted);">&rarr;</span>
                <strong style="font-size:13.5px;color:var(--ds-text);">${escapeHtml(req.requestedName)}</strong>
              </div>
              <div class="ds-caption" style="margin-top:3px;">
                ${isBankReq && req.accountHolderName ? `Holder: <b>${escapeHtml(req.accountHolderName)}</b> · ` : ''}${req.requesterEmail ? `${escapeHtml(req.requesterEmail)} · ` : ''}${req.reason ? `Reason: "${escapeHtml(req.reason)}"` : 'No reason specified'}
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px;">
              <button type="button" class="ncu-ncreq-approve ds-btn ds-btn-primary ds-btn-sm" data-req-id="${escapeHtml(req.id)}" style="background:#059669;border-color:#059669;">
                ${Icon('check', { size: 13 })}<span>${isBankReq ? 'Approve &amp; Update Bank' : 'Approve &amp; Rename'}</span>
              </button>
              <button type="button" class="ncu-ncreq-reject ds-btn ds-btn-secondary ds-btn-sm" data-req-id="${escapeHtml(req.id)}" style="color:#dc2626;">
                ${Icon('x', { size: 13 })}<span>Reject</span>
              </button>
            </div>
          </div>
        `;
        }).join('')}
      </div>
    </section>
  `;
}

export function bindAdminNameRequestsHandlers(rootEl, store, onDone) {
  if (!rootEl || !store) return;
  rootEl.querySelectorAll('.ncu-ncreq-approve').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const id = btn.dataset.reqId;
      btn.disabled = true;
      const updated = typeof store.resolveProfileChangeRequest === 'function'
        ? await store.resolveProfileChangeRequest(id, 'Approved')
        : store.reviewNameChangeRequest?.(id, 'Approved');
      if (updated) {
        const msg = updated.requestKind === 'bank_account'
          ? `Approved bank account update: "${updated.requestedName}".`
          : `Approved rename to "${updated.requestedName}".`;
        showToast(msg, 'success');
        if (typeof onDone === 'function') onDone();
      } else {
        btn.disabled = false;
      }
    });
  });
  rootEl.querySelectorAll('.ncu-ncreq-reject').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const id = btn.dataset.reqId;
      btn.disabled = true;
      const updated = typeof store.resolveProfileChangeRequest === 'function'
        ? await store.resolveProfileChangeRequest(id, 'Rejected')
        : store.reviewNameChangeRequest?.(id, 'Rejected');
      if (updated) {
        showToast(`Rejected request for "${updated.currentName}".`, 'info');
        if (typeof onDone === 'function') onDone();
      } else {
        btn.disabled = false;
      }
    });
  });
}
