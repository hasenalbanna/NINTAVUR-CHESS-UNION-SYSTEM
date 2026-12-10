// ==========================================================================
// CANVA-STYLE CANVAS ENGINE FOR INVOICE STUDIO
// Every element is independent, absolutely-positioned, selectable
// ==========================================================================

// Default positions for all invoice elements on A4 canvas (750px wide content)
export const DEFAULT_ELEMENT_REGISTRY = {
  'docTitle':        { x: 175, y: 12,  width: 400, height: 38, type: 'text',  rotation: 0,   locked: false, zIndex: 10 },
  'docNumberLabel':  { x: 20,  y: 75,  width: 120, height: 18, type: 'text',  rotation: 0,   locked: false, zIndex: 10 },
  'docNumberVal':    { x: 140, y: 75,  width: 150, height: 18, type: 'text',  rotation: 0,   locked: false, zIndex: 10 },
  'docDateLabel':    { x: 20,  y: 95,  width: 100, height: 18, type: 'text',  rotation: 0,   locked: false, zIndex: 10 },
  'docDateVal':      { x: 140, y: 95,  width: 150, height: 18, type: 'text',  rotation: 0,   locked: false, zIndex: 10 },
  'companyName':     { x: 20,  y: 125, width: 310, height: 24, type: 'text',  rotation: 0,   locked: false, zIndex: 10 },
  'regNo':           { x: 20,  y: 148, width: 200, height: 18, type: 'text',  rotation: 0,   locked: false, zIndex: 10 },
  'companyAddress':  { x: 20,  y: 168, width: 350, height: 80, type: 'text',  rotation: 0,   locked: false, zIndex: 10 },
  'companyHeader':   { x: 20,  y: 125, width: 350, height: 120,type: 'block', rotation: 0,   locked: false, zIndex: 10 },
  'companyInfo':     { x: 20,  y: 125, width: 350, height: 120,type: 'block', rotation: 0,   locked: false, zIndex: 10 },
  'logo':            { x: 550, y: 15,  width: 160, height: 72, type: 'image', rotation: 0,   locked: false, zIndex: 12 },
  'customerBox':     { x: 520, y: 125, width: 235, height: 110,type: 'block', rotation: 0,   locked: false, zIndex: 10 },
  'tableHeader':     { x: 10,  y: 250, width: 770, height: 28, type: 'text',  rotation: 0,   locked: false, zIndex: 10 },
  'tableItems':      { x: 10,  y: 250, width: 770, height: 350,type: 'block', rotation: 0,   locked: false, zIndex: 9  },
  'totalsSummary':   { x: 20,  y: 615, width: 360, height: 56, type: 'text',  rotation: 0,   locked: false, zIndex: 10 },
  'balanceDisplay':  { x: 420, y: 605, width: 250, height: 50, type: 'text',  rotation: 0,   locked: false, zIndex: 10 },
  'termsTitle':      { x: 20,  y: 685, width: 400, height: 18, type: 'text',  rotation: 0,   locked: false, zIndex: 10 },
  'termsBody':       { x: 20,  y: 705, width: 720, height: 80, type: 'text',  rotation: 0,   locked: false, zIndex: 10 },
  'bankTitle':       { x: 20,  y: 795, width: 240, height: 16, type: 'text',  rotation: 0,   locked: false, zIndex: 10 },
  'bankHolder':      { x: 20,  y: 810, width: 240, height: 16, type: 'text',  rotation: 0,   locked: false, zIndex: 10 },
  'bankNumber':      { x: 20,  y: 825, width: 240, height: 20, type: 'text',  rotation: 0,   locked: false, zIndex: 10 },
  'bankName':        { x: 20,  y: 840, width: 240, height: 16, type: 'text',  rotation: 0,   locked: false, zIndex: 10 },
  'stamp':           { x: 360, y: 770, width: 170, height: 100,type: 'image', rotation: -12, locked: false, zIndex: 12 },
  'signature':       { x: 580, y: 785, width: 180, height: 80, type: 'image', rotation: 0,   locked: false, zIndex: 11 },
  'signatoryTitle':  { x: 520, y: 865, width: 240, height: 20, type: 'text',  rotation: 0,   locked: false, zIndex: 10 },
  'issuedBy':        { x: 520, y: 885, width: 240, height: 18, type: 'text',  rotation: 0,   locked: false, zIndex: 10 },
  'footerMsg':       { x: 10,  y: 885, width: 770, height: 26, type: 'text',  rotation: 0,   locked: false, zIndex: 10 },
  'footerStrip':     { x: 10,  y: 915, width: 770, height: 46, type: 'image', rotation: 0,   locked: false, zIndex: 10 },
  'watermark':       { x: 187, y: 200, width: 420, height: 420,type: 'image', rotation: -20, locked: false, zIndex: 1  },
};

/** Merge user override positions with defaults */
export function getElemPos(id, elementRegistry = {}) {
  const def = DEFAULT_ELEMENT_REGISTRY[id] || { x: 50, y: 50, width: 200, height: 30, type: 'text', rotation: 0, locked: false, zIndex: 5 };
  const override = elementRegistry[id] || {};
  return { ...def, ...override };
}

/**
 * Render the Canva-style selection overlay:
 * - 2px solid border
 * - 8 circular resize handles at corners + edges
 * - Rotation stem + knob at top
 * - Floating mini action toolbar above
 */
export function renderCanvaSelectionOverlay({ id, allSelectedIds = [], accentColor = '#7c3aed', isLocked = false }) {
  const showGroup = allSelectedIds.length > 1;

  const miniToolbarHtml = `
    <div class="canva-mini-toolbar" data-for="${id}" style="
      position: absolute;
      top: -54px;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      align-items: center;
      gap: 3px;
      background: #18181b;
      border: 1px solid #3f3f46;
      border-radius: 24px;
      padding: 4px 10px;
      white-space: nowrap;
      z-index: 500;
      box-shadow: 0 10px 25px rgba(0,0,0,0.45);
      pointer-events: all;
      user-select: none;
    ">
      <button class="canva-act-btn canva-edit-text-btn" data-elem-id="${id}" title="Edit Text Wording Directly"
        style="background:none;border:none;color:#38bdf8;font-size:0.95rem;cursor:pointer;padding:4px 6px;border-radius:12px;line-height:1;display:flex;align-items:center;" onmouseover="this.style.color='#ffffff';this.style.background='#27272a'" onmouseout="this.style.color='#38bdf8';this.style.background='none'"></button>

      <button class="canva-act-btn canva-comment-btn" data-elem-id="${id}" title="Add Comment / Note"
        style="background:none;border:none;color:#a1a1aa;font-size:0.95rem;cursor:pointer;padding:4px 6px;border-radius:12px;line-height:1;display:flex;align-items:center;" onmouseover="this.style.color='#ffffff';this.style.background='#27272a'" onmouseout="this.style.color='#a1a1aa';this.style.background='none'"></button>

      <button class="canva-act-btn canva-lock-btn" data-elem-id="${id}" title="${isLocked ? 'Unlock Element' : 'Lock Element'}"
        style="background:none;border:none;color:${isLocked ? '#f59e0b' : '#a1a1aa'};font-size:0.95rem;cursor:pointer;padding:4px 6px;border-radius:12px;line-height:1;display:flex;align-items:center;" onmouseover="this.style.color='#ffffff';this.style.background='#27272a'" onmouseout="this.style.color='${isLocked ? '#f59e0b' : '#a1a1aa'}';this.style.background='none'">${isLocked ? '' : ''}</button>

      <button class="canva-act-btn canva-duplicate-btn" data-elem-id="${id}" title="Duplicate (Ctrl+D)"
        style="background:none;border:none;color:#a1a1aa;font-size:0.95rem;cursor:pointer;padding:4px 6px;border-radius:12px;line-height:1;display:flex;align-items:center;" onmouseover="this.style.color='#ffffff';this.style.background='#27272a'" onmouseout="this.style.color='#a1a1aa';this.style.background='none'"></button>

      <button class="canva-act-btn canva-delete-btn" data-elem-id="${id}" title="Delete (Del)"
        style="background:none;border:none;color:#ef4444;font-size:0.95rem;cursor:pointer;padding:4px 6px;border-radius:12px;line-height:1;display:flex;align-items:center;" onmouseover="this.style.color='#f87171';this.style.background='#27272a'" onmouseout="this.style.color='#ef4444';this.style.background='none'"></button>

      <span style="width: 1px; height: 16px; background: #3f3f46; margin: 0 2px;"></span>

      <!-- Layer Ordering Actions -->
      <button class="canva-act-btn canva-layer-up-btn" data-elem-id="${id}" title="Bring Forward (Ctrl+])"
        style="background:none;border:none;color:#a1a1aa;font-size:0.85rem;cursor:pointer;padding:4px 5px;border-radius:12px;line-height:1;display:flex;align-items:center;" onmouseover="this.style.color='#ffffff';this.style.background='#27272a'" onmouseout="this.style.color='#a1a1aa';this.style.background='none'"></button>

      <button class="canva-act-btn canva-layer-down-btn" data-elem-id="${id}" title="Send Backward (Ctrl+[)"
        style="background:none;border:none;color:#a1a1aa;font-size:0.85rem;cursor:pointer;padding:4px 5px;border-radius:12px;line-height:1;display:flex;align-items:center;" onmouseover="this.style.color='#ffffff';this.style.background='#27272a'" onmouseout="this.style.color='#a1a1aa';this.style.background='none'"></button>

      <button class="canva-act-btn canva-layer-front-btn" data-elem-id="${id}" title="Bring to Front (Ctrl+Shift+])"
        style="background:none;border:none;color:#a1a1aa;font-size:0.85rem;cursor:pointer;padding:4px 5px;border-radius:12px;line-height:1;display:flex;align-items:center;" onmouseover="this.style.color='#ffffff';this.style.background='#27272a'" onmouseout="this.style.color='#a1a1aa';this.style.background='none'"></button>

      <button class="canva-act-btn canva-layer-back-btn" data-elem-id="${id}" title="Send to Back (Ctrl+Shift+[)"
        style="background:none;border:none;color:#a1a1aa;font-size:0.85rem;cursor:pointer;padding:4px 5px;border-radius:12px;line-height:1;display:flex;align-items:center;" onmouseover="this.style.color='#ffffff';this.style.background='#27272a'" onmouseout="this.style.color='#a1a1aa';this.style.background='none'"></button>

      <span style="width: 1px; height: 16px; background: #3f3f46; margin: 0 2px;"></span>

      <!-- Font Size & Case Transformer Actions -->
      <button class="canva-act-btn canva-font-inc-btn" data-elem-id="${id}" title="Increase Font Size (A+)"
        style="background:none;border:none;color:#38bdf8;font-weight:900;font-size:0.85rem;cursor:pointer;padding:4px 6px;border-radius:12px;line-height:1;display:flex;align-items:center;" onmouseover="this.style.color='#ffffff';this.style.background='#27272a'" onmouseout="this.style.color='#38bdf8';this.style.background='none'">A+</button>

      <button class="canva-act-btn canva-font-dec-btn" data-elem-id="${id}" title="Decrease Font Size (A-)"
        style="background:none;border:none;color:#38bdf8;font-weight:900;font-size:0.85rem;cursor:pointer;padding:4px 6px;border-radius:12px;line-height:1;display:flex;align-items:center;" onmouseover="this.style.color='#ffffff';this.style.background='#27272a'" onmouseout="this.style.color='#38bdf8';this.style.background='none'">A-</button>

      <button class="canva-act-btn canva-case-btn" data-elem-id="${id}" title="Toggle UPPERCASE / Capitalize / lowercase (aA)"
        style="background:none;border:none;color:#fbbf24;font-weight:900;font-size:0.85rem;cursor:pointer;padding:4px 6px;border-radius:12px;line-height:1;display:flex;align-items:center;" onmouseover="this.style.color='#ffffff';this.style.background='#27272a'" onmouseout="this.style.color='#fbbf24';this.style.background='none'">aA</button>

      <button class="canva-act-btn canva-font-family-btn" data-elem-id="${id}" title="Cycle Font Family (Font)"
        style="background:none;border:none;color:#a855f7;font-weight:900;font-size:0.85rem;cursor:pointer;padding:4px 6px;border-radius:12px;line-height:1;display:flex;align-items:center;" onmouseover="this.style.color='#ffffff';this.style.background='#27272a'" onmouseout="this.style.color='#a855f7';this.style.background='none'"></button>

      <button class="canva-act-btn canva-color-btn" data-elem-id="${id}" title="Change Text Color ()"
        style="background:none;border:none;color:#ec4899;font-size:0.85rem;cursor:pointer;padding:4px 6px;border-radius:12px;line-height:1;display:flex;align-items:center;" onmouseover="this.style.color='#ffffff';this.style.background='#27272a'" onmouseout="this.style.color='#ec4899';this.style.background='none'"></button>

      <span style="width: 1px; height: 16px; background: #3f3f46; margin: 0 2px;"></span>

      <button class="canva-act-btn canva-more-btn" data-elem-id="${id}" title="More Options"
        style="background:none;border:none;color:#a1a1aa;font-size:0.95rem;cursor:pointer;padding:4px 6px;border-radius:12px;line-height:1;display:flex;align-items:center;" onmouseover="this.style.color='#ffffff';this.style.background='#27272a'" onmouseout="this.style.color='#a1a1aa';this.style.background='none'">•••</button>
    </div>
  `;

  // 8 Canva Handles (4 Corner Circles + 4 Edge Pill Bars)
  const handles = [
    // Corner Circles
    { p: 'nw', s: 'top:-7px;left:-7px;width:14px;height:14px;border-radius:50%;cursor:nwse-resize;' },
    { p: 'ne', s: 'top:-7px;right:-7px;width:14px;height:14px;border-radius:50%;cursor:nesw-resize;' },
    { p: 'sw', s: 'bottom:-7px;left:-7px;width:14px;height:14px;border-radius:50%;cursor:nesw-resize;' },
    { p: 'se', s: 'bottom:-7px;right:-7px;width:14px;height:14px;border-radius:50%;cursor:nwse-resize;' },
    // Side Pills
    { p: 'n',  s: 'top:-5px;left:50%;transform:translateX(-50%);width:26px;height:7px;border-radius:6px;cursor:ns-resize;' },
    { p: 's',  s: 'bottom:-5px;left:50%;transform:translateX(-50%);width:26px;height:7px;border-radius:6px;cursor:ns-resize;' },
    { p: 'w',  s: 'top:50%;left:-5px;transform:translateY(-50%);width:7px;height:26px;border-radius:6px;cursor:ew-resize;' },
    { p: 'e',  s: 'top:50%;right:-5px;transform:translateY(-50%);width:7px;height:26px;border-radius:6px;cursor:ew-resize;' },
  ];

  const handlesHtml = handles.map(h => `
    <div class="canva-handle-8" data-handle="${h.p}" data-elem-id="${id}" style="
      position:absolute;${h.s}
      background:#ffffff;border:2.5px solid ${accentColor};
      z-index:101;box-shadow:0 2px 6px rgba(0,0,0,0.35);pointer-events:all;box-sizing:border-box;
    "></div>
  `).join('');

  return `
    <div class="canva-selection-overlay" data-for="${id}" style="
      position:absolute;inset:-2px;
      border:2px solid ${accentColor};border-radius:3px;
      pointer-events:none;z-index:100;box-sizing:border-box;
      box-shadow:0 0 0 3px rgba(124,58,237,0.15);
    ">
      ${miniToolbarHtml}
      ${handlesHtml}

      <!-- Canva Bottom Rotation Handle -->
      <div class="canva-rotate-knob-8" data-elem-id="${id}" style="
        position:absolute;bottom:-44px;left:50%;transform:translateX(-50%);
        width:28px;height:28px;background:#ffffff;border:2px solid ${accentColor};border-radius:50%;
        cursor:grab;display:flex;align-items:center;justify-content:center;
        font-size:15px;color:#1e293b;box-shadow:0 4px 12px rgba(0,0,0,0.3);
        z-index:101;pointer-events:all;
      " title="Drag to rotate 360°">↻</div>
    </div>
  `;
}

/** Adjust layer Z-Index ordering (Bring Forward, Send Backward, Bring to Front, Send to Back) */
export function adjustElementLayer(elemId, action, cfg) {
  if (!cfg || !elemId) return;
  const isCustom = elemId.startsWith('custom_');
  const rawId = isCustom ? elemId.replace(/^custom_/, '') : elemId;

  if (isCustom && Array.isArray(cfg.canvasElements)) {
    const idx = cfg.canvasElements.findIndex(it => it.id === rawId || it.id === elemId);
    if (idx !== -1) {
      const arr = cfg.canvasElements;
      if (action === 'bring_forward' && idx < arr.length - 1) {
        const temp = arr[idx];
        arr[idx] = arr[idx + 1];
        arr[idx + 1] = temp;
      } else if (action === 'send_backward' && idx > 0) {
        const temp = arr[idx];
        arr[idx] = arr[idx - 1];
        arr[idx - 1] = temp;
      } else if (action === 'bring_to_front') {
        const [removed] = arr.splice(idx, 1);
        arr.push(removed);
      } else if (action === 'send_to_back') {
        const [removed] = arr.splice(idx, 1);
        arr.unshift(removed);
      }
      return;
    }
  }

  // Registry Built-in elements
  if (!cfg.elementRegistry) cfg.elementRegistry = {};
  const currentPos = cfg.elementRegistry[elemId] || DEFAULT_ELEMENT_REGISTRY[elemId] || {};
  let currentZ = currentPos.zIndex || 10;

  const allZ = Object.values(cfg.elementRegistry).map(p => p.zIndex || 10);
  const maxZ = Math.max(100, ...allZ);
  const minZ = Math.min(1, ...allZ);

  if (action === 'bring_forward') {
    currentZ = currentZ + 1;
  } else if (action === 'send_backward') {
    currentZ = Math.max(1, currentZ - 1);
  } else if (action === 'bring_to_front') {
    currentZ = maxZ + 10;
  } else if (action === 'send_to_back') {
    currentZ = Math.max(1, minZ - 1);
  }

  cfg.elementRegistry[elemId] = {
    ...currentPos,
    zIndex: currentZ
  };
}

/**
 * Get inline CSS for a canvas element wrapper div
 */
export function elemWrapperCss(pos, isSelected, isInteractiveDrag) {
  const { x, y, width, height, rotation, zIndex, locked } = pos;
  return [
    `position:absolute`,
    `left:${x}px`,
    `top:${y}px`,
    `width:${width}px`,
    `min-height:${height}px`,
    `transform:rotate(${rotation || 0}deg)`,
    `z-index:${isSelected ? 1000 : (zIndex || 5)}`,
    `box-sizing:border-box`,
    `user-select:none`,
    `overflow:visible`,
    isInteractiveDrag ? `touch-action:none` : '',
    isInteractiveDrag ? `cursor:${locked ? 'not-allowed' : 'grab'}` : '',
  ].filter(Boolean).join(';');
}
