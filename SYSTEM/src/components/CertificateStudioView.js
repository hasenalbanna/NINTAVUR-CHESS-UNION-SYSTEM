// ==========================================================================
// NINTAVUR CHESS UNION — BULK CERTIFICATE GENERATOR & STUDENT AWARDS STUDIO
// - Upload any Certificate Image Template (PNG/JPG)
// - Drag & place the {{STUDENT_NAME}} text holder (plus optional Title & Date)
// - Auto-fill ALL names from Academy Students (by Branch) OR Uploaded/Pasted List
// - Export personalized PNGs OR Award directly to Students' Achievements in D1!
// ==========================================================================
import { escapeHtml, showToast } from '../utils/helpers.js';
import { Icon } from '../utils/uiSystem.js';

const FONT_FAMILIES = [
  { label: 'Classic Serif (Georgia)', value: "Georgia, 'Times New Roman', serif" },
  { label: 'Royal Display (Palatino)', value: "'Palatino Linotype', 'Book Antiqua', serif" },
  { label: 'Modern Clean (Inter)', value: 'Inter, system-ui, sans-serif' },
  { label: 'Elegant Script (Cursive)', value: "'Brush Script MT', 'Segoe Script', cursive" }
];

function createDefaultTemplateDataUrl() {
  const c = document.createElement('canvas');
  c.width = 1400;
  c.height = 990;
  const g = c.getContext('2d');
  // Cream royal parchment background
  const grad = g.createLinearGradient(0, 0, 1400, 990);
  grad.addColorStop(0, '#fdfbf7');
  grad.addColorStop(1, '#f4ecdc');
  g.fillStyle = grad;
  g.fillRect(0, 0, 1400, 990);
  // Double royal gold & navy border
  g.strokeStyle = '#0f172a';
  g.lineWidth = 18;
  g.strokeRect(32, 32, 1336, 926);
  g.strokeStyle = '#d4af37';
  g.lineWidth = 6;
  g.strokeRect(56, 56, 1288, 878);
  // Header
  g.fillStyle = '#0f172a';
  g.font = '800 32px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('NINTAVUR CHESS UNION', 700, 165);
  g.fillStyle = '#b45309';
  g.font = '700 62px Georgia, serif';
  g.fillText('CERTIFICATE OF ACHIEVEMENT', 700, 265);
  g.fillStyle = '#475569';
  g.font = 'italic 26px Georgia, serif';
  g.fillText('This prestigious certificate is proudly presented to', 700, 355);
  // Underline for name placeholder
  g.strokeStyle = '#d4af37';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(280, 545);
  g.lineTo(1120, 545);
  g.stroke();
  // Signatures footer
  g.fillStyle = '#334155';
  g.font = '700 22px Georgia, serif';
  g.fillText('President — Nintavur Chess Union', 360, 860);
  g.fillText('Chief Coach / Arbiter', 1040, 860);
  g.strokeStyle = '#94a3b8';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(200, 820); g.lineTo(520, 820);
  g.moveTo(880, 820); g.lineTo(1200, 820);
  g.stroke();
  return c.toDataURL('image/png');
}

function renderCertificateToCanvas(img, {
  nameText,
  titleText,
  dateText,
  nameHolder,
  titleHolder,
  dateHolder,
  maxWidth = 1400
}) {
  const scale = img.naturalWidth > maxWidth ? (maxWidth / img.naturalWidth) : 1;
  const w = Math.round(img.naturalWidth * scale);
  const h = Math.round(img.naturalHeight * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);

  const drawHolder = (holder, rawText) => {
    if (!holder?.enabled || !rawText) return;
    const text = holder.uppercase ? String(rawText).toUpperCase() : String(rawText);
    const px = (holder.xPct / 100) * w;
    const py = (holder.yPct / 100) * h;
    const fontSize = Math.max(12, Math.round((holder.sizePct / 100) * h));
    const weight = holder.bold ? '800' : '600';
    const italic = holder.italic ? 'italic ' : '';
    ctx.font = `${italic}${weight} ${fontSize}px ${holder.font}`;
    ctx.fillStyle = holder.color || '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, px, py);
  };

  drawHolder(nameHolder, nameText);
  drawHolder(titleHolder, titleText);
  drawHolder(dateHolder, dateText);
  return canvas;
}

export function renderCertificateStudioView(container, store) {
  if (!container || !store) return;

  // Immediate loading skeleton before synchronous canvas template generation
  container.innerHTML = `
    <div style="padding:16px;max-width:1360px;margin:0 auto;display:flex;flex-direction:column;gap:16px;">
      <div class="ui-skeleton" style="height:48px;width:280px;border-radius:14px;"></div>
      <div style="display:grid;grid-template-columns:minmax(0,1.45fr) 390px;gap:16px;">
        <div class="ui-skeleton" style="height:420px;border-radius:24px;"></div>
        <div class="ui-skeleton" style="height:420px;border-radius:24px;"></div>
      </div>
    </div>
  `;

  const renderFatalError = (err) => {
    container.innerHTML = `
      <div style="padding:24px;max-width:640px;margin:24px auto;">
        <div class="ui-card" style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;">
          <h2 class="ui-section-title" style="margin:0;">Unable to load Certificate studio</h2>
          <p class="ui-caption" style="margin:0;font-size:14px;">${escapeHtml(err?.message || 'An unexpected rendering error occurred.')}</p>
          <button type="button" id="cs-fatal-retry" class="ui-btn ui-btn--primary">Retry</button>
        </div>
      </div>
    `;
    container.querySelector('#cs-fatal-retry')?.addEventListener('click', () => renderCertificateStudioView(container, store));
  };

  let templateUrl = '';
  let templateImg = new Image();
  try {
    templateUrl = createDefaultTemplateDataUrl();
    templateImg.src = templateUrl;
  } catch (err) {
    console.error('[CertificateStudio] Template init failed:', err);
    renderFatalError(err);
    return;
  }

  const branches = Array.isArray(store.branches) ? store.branches.filter(Boolean) : [];
  const allStudents = Array.isArray(store.customers) ? store.customers.filter(s => s && s.name && !s.deleted) : [];

  let sourceMode = 'students'; // 'students' | 'custom'
  let branchFilter = 'ALL';
  let selectedStudentIds = new Set(allStudents.slice(0, 5).map(s => String(s.id)));
  let customNamesText = '';
  let previewIndex = 0;

  let achievementTitle = 'Outstanding Chess Excellence';
  let achievementDate = new Date().toISOString().slice(0, 10);

  const nameHolder = {
    enabled: true,
    xPct: 50,
    yPct: 49,
    sizePct: 6.2,
    color: '#0f172a',
    font: FONT_FAMILIES[0].value,
    bold: true,
    italic: false,
    uppercase: true
  };
  const titleHolder = {
    enabled: true,
    xPct: 50,
    yPct: 62,
    sizePct: 3.1,
    color: '#b45309',
    font: FONT_FAMILIES[0].value,
    bold: true,
    italic: false,
    uppercase: false
  };
  const dateHolder = {
    enabled: true,
    xPct: 50,
    yPct: 71,
    sizePct: 2.3,
    color: '#334155',
    font: FONT_FAMILIES[2].value,
    bold: false,
    italic: false,
    uppercase: false
  };

  let activeHolderKey = 'name'; // 'name' | 'title' | 'date'
  const certSectionOpen = { stage: true, details: true };

  const getFilteredStudents = () => allStudents.filter((s) => {
    if (branchFilter === 'ALL') return true;
    return String(s.branchId || '') === String(branchFilter);
  });

  const getRecipientQueue = () => {
    if (sourceMode === 'custom') {
      return customNamesText
        .split(/\r?\n|,/)
        .map(s => s.trim())
        .filter(Boolean)
        .map((name, i) => ({ id: `custom-${i}`, name, student: null }));
    }
    return allStudents
      .filter(s => selectedStudentIds.has(String(s.id)))
      .map(s => ({ id: String(s.id), name: s.name, student: s }));
  };

  const getHolderByKey = (k) => (k === 'title' ? titleHolder : k === 'date' ? dateHolder : nameHolder);

  const render = () => {
    const queue = getRecipientQueue();
    if (previewIndex >= queue.length) previewIndex = Math.max(0, queue.length - 1);
    const currentRec = queue[previewIndex] || { name: 'STUDENT FULL NAME', student: null };
    const filteredStu = getFilteredStudents();
    const activeH = getHolderByKey(activeHolderKey);

    container.innerHTML = `
      <div style="padding:14px 18px 80px;max-width:1360px;margin:0 auto;display:flex;flex-direction:column;gap:16px;font-family:var(--font-sans);">
        <!-- Header -->
        <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div>
            <h1 class="ui-page-title">Certificate <span class="ui-page-title-muted">studio</span></h1>
            <p class="ui-caption" style="margin:6px 0 0;font-size:14px;">Upload a certificate template, drag the <strong>Name holder</strong> onto the stage, and generate or award certificates to students.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <label class="ui-btn ui-btn--secondary" style="cursor:pointer;">
              ${Icon('upload', { size: 15 })}<span>Upload template</span>
              <input type="file" id="cs-tpl-upload" accept="image/*" style="display:none;" />
            </label>
            <button type="button" id="cs-download-one" class="ui-btn ui-btn--secondary" ${queue.length === 0 ? 'disabled' : ''}>
              ${Icon('download', { size: 15 })}<span>Preview PNG</span>
            </button>
            <button type="button" id="cs-download-all" class="ui-btn ui-btn--primary" ${queue.length === 0 ? 'disabled' : ''}>
              ${Icon('download', { size: 15 })}<span>Download all (${queue.length})</span>
            </button>
            ${sourceMode === 'students' ? `
              <button type="button" id="cs-award-students" class="ui-btn ui-btn--secondary" style="border-color:var(--success);color:var(--success);" ${queue.length === 0 ? 'disabled' : ''}>
                ${Icon('award', { size: 15 })}<span>Award to ${queue.length} student${queue.length === 1 ? '' : 's'}</span>
              </button>
            ` : ''}
          </div>
        </div>

        <div style="display:grid;grid-template-columns:minmax(0,1.45fr) 390px;gap:16px;align-items:start;" class="cs-studio-grid">
          <!-- LEFT: Interactive Drag-and-Drop Certificate Stage -->
          <div class="ui-card" style="padding:16px;display:flex;flex-direction:column;gap:14px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <div style="font-size:15px;font-weight:600;color:var(--text-primary);">
                Interactive template stage <span class="ui-caption">(drag text boxes directly)</span>
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <button type="button" id="cs-prev-rec" class="ui-btn ui-btn--secondary ui-btn--icon" ${queue.length <= 1 ? 'disabled' : ''} aria-label="Previous recipient">◀</button>
                <span style="font-size:13px;font-weight:600;color:var(--text-primary);min-width:120px;text-align:center;">
                  ${queue.length ? `${previewIndex + 1} / ${queue.length} · ${escapeHtml(currentRec.name.slice(0, 16))}` : 'Sample preview'}
                </span>
                <button type="button" id="cs-next-rec" class="ui-btn ui-btn--secondary ui-btn--icon" ${queue.length <= 1 ? 'disabled' : ''} aria-label="Next recipient">▶</button>
                <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm cs-sec-toggle" data-cs-sec="stage" aria-expanded="${certSectionOpen.stage ? 'true' : 'false'}" style="border-radius:999px;min-height:32px;height:32px;padding:0 10px;gap:4px;">
                  <span style="font-size:11.5px;font-weight:700;">${certSectionOpen.stage ? 'Minimize' : 'Expand'}</span>
                  <span style="display:inline-flex;transition:transform 0.18s ease;transform:rotate(${certSectionOpen.stage ? '0deg' : '-90deg'});">${Icon('chevron-down', { size: 14 })}</span>
                </button>
              </div>
            </div>

            ${!certSectionOpen.stage ? '' : `
            <!-- Interactive Stage Wrapper -->
            <div id="cs-stage" style="position:relative;width:100%;border-radius:18px;overflow:hidden;border:1px solid var(--border);background:var(--surface-raised);user-select:none;touch-action:none;">
              <img id="cs-stage-img" src="${escapeHtml(templateUrl)}" alt="Certificate Template" style="display:block;width:100%;height:auto;pointer-events:none;" />

              ${[
                { key: 'name', holder: nameHolder, text: currentRec.name, tag: '{{STUDENT_NAME}}' },
                { key: 'title', holder: titleHolder, text: achievementTitle, tag: '{{ACHIEVEMENT}}' },
                { key: 'date', holder: dateHolder, text: achievementDate, tag: '{{DATE}}' }
              ].map(({ key, holder, text, tag }) => {
                if (!holder.enabled) return '';
                const disp = holder.uppercase ? String(text || tag).toUpperCase() : String(text || tag);
                const isActive = activeHolderKey === key;
                return `
                  <div class="cs-drag-box" data-drag-key="${key}" style="
                    position:absolute;
                    left:${holder.xPct}%;
                    top:${holder.yPct}%;
                    transform:translate(-50%,-50%);
                    cursor:grab;
                    padding:4px 12px;
                    border-radius:8px;
                    border:2px dashed ${isActive ? '#2563eb' : 'rgba(217,119,6,0.65)'};
                    background:${isActive ? 'rgba(37,99,235,0.12)' : 'rgba(255,255,255,0.06)'};
                    font-family:${holder.font};
                    font-weight:${holder.bold ? '800' : '600'};
                    font-style:${holder.italic ? 'italic' : 'normal'};
                    color:${holder.color} !important;
                    white-space:nowrap;
                    line-height:1.15;
                  " data-size-pct="${holder.sizePct}">
                    <span style="position:absolute;top:-17px;left:50%;transform:translateX(-50%);font-family:Inter,sans-serif;font-size:9px;font-weight:800;font-style:normal;background:${isActive ? '#2563eb' : '#d97706'};color:#fff;padding:1px 6px;border-radius:999px;pointer-events:none;">${tag}</span>
                    ${escapeHtml(disp)}
                  </div>
                `;
              }).join('')}
            </div>

            <!-- Text Holder Styling Bar -->
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;padding:12px;border-radius:12px;background:var(--ds-surface-2,rgba(255,255,255,0.03));border:1px solid var(--ds-border);">
              <div>
                <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Selected Holder</label>
                <select id="cs-holder-sel" class="ds-select">
                  <option value="name" ${activeHolderKey === 'name' ? 'selected' : ''}>Student Name</option>
                  <option value="title" ${activeHolderKey === 'title' ? 'selected' : ''}>Achievement Title</option>
                  <option value="date" ${activeHolderKey === 'date' ? 'selected' : ''}>Issue Date</option>
                </select>
              </div>
              <div>
                <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Font Family</label>
                <select id="cs-h-font" class="ds-select">
                  ${FONT_FAMILIES.map(f => `<option value="${escapeHtml(f.value)}" ${activeH.font === f.value ? 'selected' : ''}>${escapeHtml(f.label)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Text Size (${activeH.sizePct.toFixed(1)}%)</label>
                <input id="cs-h-size" type="range" min="1.5" max="11" step="0.2" value="${activeH.sizePct}" style="width:100%;" />
              </div>
              <div>
                <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Color &amp; Style</label>
                <div style="display:flex;align-items:center;gap:6px;">
                  <input id="cs-h-color" type="color" value="${escapeHtml(activeH.color)}" style="width:34px;height:30px;border:none;border-radius:6px;cursor:pointer;" />
                  <button type="button" id="cs-h-bold" class="ds-btn ds-btn-sm ${activeH.bold ? 'ds-btn-primary' : 'ds-btn-secondary'}" style="padding:4px 8px;">B</button>
                  <button type="button" id="cs-h-upper" class="ds-btn ds-btn-sm ${activeH.uppercase ? 'ds-btn-primary' : 'ds-btn-secondary'}" style="padding:4px 8px;">AA</button>
                  ${activeHolderKey !== 'name' ? `
                    <button type="button" id="cs-h-toggle" class="ds-btn ds-btn-sm ${activeH.enabled ? 'ds-btn-primary' : 'ds-btn-secondary'}" style="padding:4px 8px;">${activeH.enabled ? 'On' : 'Off'}</button>
                  ` : ''}
                </div>
              </div>
            </div>
            `}
          </div>

          <!-- RIGHT: Certificate Details & Recipient Names -->
          <div class="ds-card" style="padding:14px;display:flex;flex-direction:column;gap:12px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <span style="font-size:14px;font-weight:800;color:var(--text-primary);">Details &amp; Recipients (${queue.length})</span>
              <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm cs-sec-toggle" data-cs-sec="details" aria-expanded="${certSectionOpen.details ? 'true' : 'false'}" style="border-radius:999px;min-height:32px;height:32px;padding:0 10px;gap:4px;">
                <span style="font-size:11.5px;font-weight:700;">${certSectionOpen.details ? 'Minimize' : 'Expand'}</span>
                <span style="display:inline-flex;transition:transform 0.18s ease;transform:rotate(${certSectionOpen.details ? '0deg' : '-90deg'});">${Icon('chevron-down', { size: 14 })}</span>
              </button>
            </div>
            ${!certSectionOpen.details ? '' : `
            <div>
              <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Achievement / Event Title</label>
              <input id="cs-ach-title" class="ds-input" value="${escapeHtml(achievementTitle)}" placeholder="e.g., District Chess Champion 2026" />
            </div>
            <div>
              <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Award Date</label>
              <input id="cs-ach-date" type="date" class="ds-input" value="${escapeHtml(achievementDate)}" />
            </div>

            <!-- Source Mode Switch -->
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:4px;border-radius:10px;background:var(--ds-surface-2,rgba(255,255,255,0.05));">
              <button type="button" id="cs-mode-students" class="ds-btn ds-btn-sm ${sourceMode === 'students' ? 'ds-btn-primary' : ''}">Academy Students</button>
              <button type="button" id="cs-mode-custom" class="ds-btn ds-btn-sm ${sourceMode === 'custom' ? 'ds-btn-primary' : ''}">Upload / Paste Names</button>
            </div>

            ${sourceMode === 'students' ? `
              <div style="display:flex;gap:6px;align-items:center;">
                <select id="cs-branch-sel" class="ds-select" style="flex:1;">
                  <option value="ALL" ${branchFilter === 'ALL' ? 'selected' : ''}>All Branches (${allStudents.length})</option>
                  ${branches.map(b => `<option value="${escapeHtml(b.id)}" ${String(branchFilter) === String(b.id) ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('')}
                </select>
                <button type="button" id="cs-select-all" class="ds-btn ds-btn-secondary ds-btn-sm">All</button>
                <button type="button" id="cs-select-none" class="ds-btn ds-btn-secondary ds-btn-sm">None</button>
              </div>
              <div style="max-height:320px;overflow-y:auto;display:flex;flex-direction:column;gap:5px;padding-right:4px;">
                ${filteredStu.map(s => {
                  const checked = selectedStudentIds.has(String(s.id));
                  return `
                    <label style="display:flex;align-items:center;gap:8px;padding:7px 9px;border-radius:9px;border:1px solid ${checked ? 'var(--ds-accent,#2563eb)' : 'var(--ds-border)'};background:${checked ? 'rgba(37,99,235,0.1)' : 'transparent'};cursor:pointer;font-size:12.5px;">
                      <input type="checkbox" class="cs-stu-cb" value="${escapeHtml(s.id)}" ${checked ? 'checked' : ''} />
                      <div style="min-width:0;flex:1;">
                        <div style="font-weight:700;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(s.name)}</div>
                        <div class="ds-caption" style="font-size:10.5px;">${escapeHtml(s.branchName || 'Branch')} · ${(s.achievements || []).length} cert(s)</div>
                      </div>
                    </label>
                  `;
                }).join('') || '<div class="ds-caption" style="padding:14px;text-align:center;">No students in this branch.</div>'}
              </div>
            ` : `
              <div style="display:flex;flex-direction:column;gap:8px;">
                <label class="ds-btn ds-btn-secondary ds-btn-sm" style="cursor:pointer;justify-content:center;">
                  📄 Upload .TXT or .CSV Name List
                  <input type="file" id="cs-names-file" accept=".txt,.csv" style="display:none;" />
                </label>
                <textarea id="cs-custom-names" class="ds-input" rows="10" style="height:auto;padding:10px;font-size:12.5px;" placeholder="Enter one student name per line...&#10;A. Rahman&#10;M. Luqman&#10;F. Zainab">${escapeHtml(customNamesText)}</textarea>
                <div class="ds-caption">Every line automatically creates a personalized certificate with that name placed at the <strong>{{STUDENT_NAME}}</strong> holder!</div>
              </div>
            `}
            `}
          </div>
        </div>
      </div>
      <style>
        @media (max-width: 960px) {
          .cs-studio-grid { grid-template-columns: 1fr !important; }
        }
      </style>
    `;

    // Sync live preview font sizes relative to rendered image height
    const updateOverlayFontSizes = () => {
      const stageImg = container.querySelector('#cs-stage-img');
      if (!stageImg || !stageImg.clientHeight) return;
      const h = stageImg.clientHeight;
      container.querySelectorAll('.cs-drag-box[data-size-pct]').forEach((box) => {
        const pct = Number(box.dataset.sizePct) || 5;
        box.style.fontSize = `${Math.max(10, Math.round((pct / 100) * h))}px`;
      });
    };
    const stageImg = container.querySelector('#cs-stage-img');
    if (stageImg) {
      if (stageImg.complete) updateOverlayFontSizes();
      else stageImg.onload = updateOverlayFontSizes;
    }

    container.querySelectorAll('.cs-sec-toggle[data-cs-sec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const k = btn.dataset.csSec;
        if (k && k in certSectionOpen) {
          certSectionOpen[k] = !certSectionOpen[k];
          render();
        }
      });
    });

    // Dragging logic for text holders
    const stageEl = container.querySelector('#cs-stage');
    container.querySelectorAll('.cs-drag-box').forEach((box) => {
      box.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const key = box.dataset.dragKey;
        activeHolderKey = key;
        const holder = getHolderByKey(key);
        const rect = stageEl.getBoundingClientRect();
        box.style.cursor = 'grabbing';
        const onMove = (ev) => {
          const x = Math.max(5, Math.min(95, ((ev.clientX - rect.left) / rect.width) * 100));
          const y = Math.max(5, Math.min(95, ((ev.clientY - rect.top) / rect.height) * 100));
          holder.xPct = Math.round(x * 10) / 10;
          holder.yPct = Math.round(y * 10) / 10;
          box.style.left = `${holder.xPct}%`;
          box.style.top = `${holder.yPct}%`;
        };
        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          render();
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });
    });

    // Template upload
    container.querySelector('#cs-tpl-upload')?.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        templateUrl = r.result;
        templateImg = new Image();
        templateImg.onload = () => render();
        templateImg.src = templateUrl;
      };
      r.readAsDataURL(f);
    });

    // Holder style controls
    container.querySelector('#cs-holder-sel')?.addEventListener('change', (e) => { activeHolderKey = e.target.value; render(); });
    container.querySelector('#cs-h-font')?.addEventListener('change', (e) => { activeH.font = e.target.value; render(); });
    container.querySelector('#cs-h-size')?.addEventListener('input', (e) => { activeH.sizePct = Number(e.target.value); updateOverlayFontSizes(); });
    container.querySelector('#cs-h-size')?.addEventListener('change', (e) => { activeH.sizePct = Number(e.target.value); render(); });
    container.querySelector('#cs-h-color')?.addEventListener('input', (e) => {
      activeH.color = e.target.value;
      const box = container.querySelector(`.cs-drag-box[data-drag-key="${activeHolderKey}"]`);
      if (box) box.style.setProperty('color', activeH.color, 'important');
    });
    container.querySelector('#cs-h-color')?.addEventListener('change', (e) => {
      activeH.color = e.target.value;
      const box = container.querySelector(`.cs-drag-box[data-drag-key="${activeHolderKey}"]`);
      if (box) box.style.setProperty('color', activeH.color, 'important');
    });
    container.querySelector('#cs-h-bold')?.addEventListener('click', () => { activeH.bold = !activeH.bold; render(); });
    container.querySelector('#cs-h-upper')?.addEventListener('click', () => { activeH.uppercase = !activeH.uppercase; render(); });
    container.querySelector('#cs-h-toggle')?.addEventListener('click', () => { activeH.enabled = !activeH.enabled; render(); });

    // Title & Date
    container.querySelector('#cs-ach-title')?.addEventListener('input', (e) => { achievementTitle = e.target.value; });
    container.querySelector('#cs-ach-title')?.addEventListener('change', () => render());
    container.querySelector('#cs-ach-date')?.addEventListener('change', (e) => { achievementDate = e.target.value; render(); });

    // Mode & Recipient selectors
    container.querySelector('#cs-mode-students')?.addEventListener('click', () => { sourceMode = 'students'; previewIndex = 0; render(); });
    container.querySelector('#cs-mode-custom')?.addEventListener('click', () => { sourceMode = 'custom'; previewIndex = 0; render(); });
    container.querySelector('#cs-branch-sel')?.addEventListener('change', (e) => { branchFilter = e.target.value; render(); });
    container.querySelector('#cs-select-all')?.addEventListener('click', () => {
      getFilteredStudents().forEach(s => selectedStudentIds.add(String(s.id)));
      render();
    });
    container.querySelector('#cs-select-none')?.addEventListener('click', () => {
      getFilteredStudents().forEach(s => selectedStudentIds.delete(String(s.id)));
      render();
    });
    container.querySelectorAll('.cs-stu-cb').forEach((cb) => {
      cb.addEventListener('change', () => {
        if (cb.checked) selectedStudentIds.add(cb.value);
        else selectedStudentIds.delete(cb.value);
        render();
      });
    });

    container.querySelector('#cs-custom-names')?.addEventListener('input', (e) => { customNamesText = e.target.value; });
    container.querySelector('#cs-custom-names')?.addEventListener('change', () => render());
    container.querySelector('#cs-names-file')?.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        customNamesText = String(r.result || '').replace(/^name\s*$/im, '').trim();
        previewIndex = 0;
        render();
        showToast(`Loaded ${getRecipientQueue().length} names from file!`, 'success');
      };
      r.readAsText(f);
    });

    // Prev / Next preview
    container.querySelector('#cs-prev-rec')?.addEventListener('click', () => {
      previewIndex = (previewIndex - 1 + queue.length) % queue.length;
      render();
    });
    container.querySelector('#cs-next-rec')?.addEventListener('click', () => {
      previewIndex = (previewIndex + 1) % queue.length;
      render();
    });

    // Download helper
    const triggerDownload = (dataUrl, filename) => {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    };

    // Download current preview PNG
    container.querySelector('#cs-download-one')?.addEventListener('click', () => {
      if (!templateImg.complete || !templateImg.naturalWidth) return;
      const canvas = renderCertificateToCanvas(templateImg, {
        nameText: currentRec.name,
        titleText: achievementTitle,
        dateText: achievementDate,
        nameHolder,
        titleHolder,
        dateHolder
      });
      const safeName = String(currentRec.name || 'Certificate').replace(/[^a-z0-9_-]+/gi, '_');
      triggerDownload(canvas.toDataURL('image/png'), `NCU_Certificate_${safeName}.png`);
      showToast(`Downloaded certificate for ${currentRec.name}!`, 'success');
    });

    // Batch Generate & Download ALL
    container.querySelector('#cs-download-all')?.addEventListener('click', async () => {
      if (!queue.length || !templateImg.complete) return;
      showToast(`Generating ${queue.length} personalized certificates...`, 'info');
      for (let i = 0; i < queue.length; i++) {
        const rec = queue[i];
        const canvas = renderCertificateToCanvas(templateImg, {
          nameText: rec.name,
          titleText: achievementTitle,
          dateText: achievementDate,
          nameHolder,
          titleHolder,
          dateHolder
        });
        const safeName = String(rec.name || `Student_${i + 1}`).replace(/[^a-z0-9_-]+/gi, '_');
        triggerDownload(canvas.toDataURL('image/png'), `NCU_Certificate_${safeName}.png`);
        await new Promise(res => setTimeout(res, 180));
      }
      showToast(`Generated & downloaded all ${queue.length} certificates!`, 'success');
    });

    // Award & Attach directly to Selected Student Profiles in Cloudflare D1!
    container.querySelector('#cs-award-students')?.addEventListener('click', () => {
      const stuQueue = queue.filter(q => q.student);
      if (!stuQueue.length) return showToast('Select at least one Academy Student first.', 'warning');
      if (!confirm(`Award "${achievementTitle}" certificate to ${stuQueue.length} selected student profile(s)? They will immediately see it in their Achievements section.`)) return;

      const issuedBy = store.currentUser?.name || 'Nintavur Chess Union Admin';
      const nowIso = new Date().toISOString();
      let awarded = 0;

      stuQueue.forEach((rec) => {
        const canvas = renderCertificateToCanvas(templateImg, {
          nameText: rec.name,
          titleText: achievementTitle,
          dateText: achievementDate,
          nameHolder,
          titleHolder,
          dateHolder,
          maxWidth: 1100
        });
        const certDataUrl = canvas.toDataURL('image/jpeg', 0.84);
        const existingStu = (store.customers || []).find(c => String(c.id) === String(rec.student.id));
        if (!existingStu) return;
        const prevAch = Array.isArray(existingStu.achievements) ? existingStu.achievements : [];
        const newAch = {
          id: `ach-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: achievementTitle || 'Certificate of Achievement',
          date: achievementDate || nowIso.slice(0, 10),
          issuedBy,
          certificateDataUrl: certDataUrl,
          issuedAt: nowIso
        };
        if (typeof store.saveStudent === 'function') {
          store.saveStudent({
            ...existingStu,
            achievements: [newAch, ...prevAch]
          });
          awarded++;
        }
      });

      showToast(`🏆 Awarded certificates to ${awarded} student profile(s)!`, 'success');
      render();
    });
  };

  try {
    render();
  } catch (err) {
    console.error('[CertificateStudio] Render failed:', err);
    renderFatalError(err);
  }
}
