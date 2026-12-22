// ==========================================================================
// NINTAVUR CHESS UNION — GOLDEN TICKET RENDERER, DOWNLOADER & POPUP ENGINE
// - Renders personalized Student / Coach names onto GOLDEN TICKET 2026.png
// - Provides high-res PNG download & liquid glassmorphism winner popup
// - Syncs unseen tracking per member & generates WhatsApp Shop claim links
// ==========================================================================
import { escapeHtml, showToast } from './helpers.js';
import { Icon } from './uiSystem.js';

export const DEFAULT_GOLDEN_TICKET_TEMPLATE = '/assets/golden_ticket_2026.png';
const NCU_SHOP_WHATSAPP_NUMBER = '94761123832';

export const TICKET_FONT_FAMILIES = [
  { label: 'Classic Serif (Georgia)', value: "Georgia, 'Times New Roman', serif" },
  { label: 'Royal Display (Palatino)', value: "'Palatino Linotype', 'Book Antiqua', serif" },
  { label: 'Modern Clean (Inter Tight)', value: "'Inter Tight Variable', Inter, system-ui, sans-serif" },
  { label: 'Elegant Script (Cursive)', value: "'Brush Script MT', 'Segoe Script', cursive" }
];

export function createDefaultTicketHolders() {
  return {
    nameHolder: {
      enabled: true,
      xPct: 51.1,
      yPct: 71.3,
      sizePct: 4.5,
      maxWidthPct: 28.5,
      color: '#0f172a',
      font: TICKET_FONT_FAMILIES[0].value,
      bold: true,
      italic: false,
      uppercase: true
    },
    codeHolder: {
      enabled: false,
      xPct: 51.1,
      yPct: 81.2,
      sizePct: 2.3,
      maxWidthPct: 38,
      color: '#fef08a',
      font: TICKET_FONT_FAMILIES[2].value,
      bold: true,
      italic: false,
      uppercase: true
    },
    offerHolder: {
      enabled: false,
      xPct: 51.1,
      yPct: 20.5,
      sizePct: 2.4,
      maxWidthPct: 42,
      color: '#fef3c7',
      font: TICKET_FONT_FAMILIES[0].value,
      bold: true,
      italic: false,
      uppercase: true
    }
  };
}

export function normalizeTicketHolders(raw) {
  const def = createDefaultTicketHolders();
  if (!raw || typeof raw !== 'object') return def;
  return {
    nameHolder: { ...def.nameHolder, ...(raw.nameHolder || {}) },
    codeHolder: { ...def.codeHolder, ...(raw.codeHolder || {}) },
    offerHolder: { ...def.offerHolder, ...(raw.offerHolder || {}) }
  };
}

const _imgCache = new Map();

export function loadTicketImage(src) {
  const cleanSrc = String(src || '').trim() || DEFAULT_GOLDEN_TICKET_TEMPLATE;
  if (_imgCache.has(cleanSrc)) return _imgCache.get(cleanSrc);
  const promise = new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      if (cleanSrc !== DEFAULT_GOLDEN_TICKET_TEMPLATE) {
        loadTicketImage(DEFAULT_GOLDEN_TICKET_TEMPLATE).then(resolve).catch(reject);
      } else {
        reject(new Error('Could not load Golden Ticket template image.'));
      }
    };
    img.src = cleanSrc;
  });
  _imgCache.set(cleanSrc, promise);
  return promise;
}

export function renderGoldenTicketToCanvas(img, {
  recipientName = '',
  ticketCode = '',
  offerText = '',
  holders = null,
  maxWidth = 1050
} = {}) {
  const { nameHolder, codeHolder, offerHolder } = normalizeTicketHolders(holders);
  const natW = img.naturalWidth || img.width || 1050;
  const natH = img.naturalHeight || img.height || 600;
  const scale = natW > maxWidth ? (maxWidth / natW) : 1;
  const w = Math.round(natW * scale);
  const h = Math.round(natH * scale);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);

  const drawHolder = (holder, rawText) => {
    if (!holder?.enabled || !rawText) return;
    const text = holder.uppercase ? String(rawText).toUpperCase() : String(rawText);
    const px = ((Number(holder.xPct) || 50) / 100) * w;
    const py = ((Number(holder.yPct) || 50) / 100) * h;
    let fontSize = Math.max(11, Math.round(((Number(holder.sizePct) || 4.5) / 100) * h));
    const weight = holder.bold !== false ? '800' : '600';
    const italic = holder.italic ? 'italic ' : '';
    const fontFamily = holder.font || TICKET_FONT_FAMILIES[0].value;
    const maxPxWidth = ((Number(holder.maxWidthPct) || 34) / 100) * w;

    ctx.font = `${italic}${weight} ${fontSize}px ${fontFamily}`;
    let measured = ctx.measureText(text).width;
    while (measured > maxPxWidth && fontSize > 11) {
      fontSize -= 1;
      ctx.font = `${italic}${weight} ${fontSize}px ${fontFamily}`;
      measured = ctx.measureText(text).width;
    }

    ctx.fillStyle = holder.color || '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, px, py);
  };

  drawHolder(nameHolder, recipientName);
  drawHolder(codeHolder, ticketCode);
  drawHolder(offerHolder, offerText);
  return canvas;
}

export async function renderGoldenTicketDataUrl(ticket, recipientNameOverride = '', { maxWidth = 1050, mime = 'image/png', quality = 0.92 } = {}) {
  const img = await loadTicketImage(ticket?.templateUrl || DEFAULT_GOLDEN_TICKET_TEMPLATE);
  const nameText = String(recipientNameOverride || ticket?.recipientName || 'NCU MEMBER').trim();
  const canvas = renderGoldenTicketToCanvas(img, {
    recipientName: nameText,
    ticketCode: ticket?.ticketCode || '',
    offerText: ticket?.offerDiscount || ticket?.offerTitle || '',
    holders: ticket?.holders || null,
    maxWidth
  });
  return canvas.toDataURL(mime, quality);
}

export async function downloadGoldenTicketPng(ticket, recipientNameOverride = '') {
  try {
    const nameText = String(recipientNameOverride || ticket?.recipientName || 'Member').trim();
    const dataUrl = await renderGoldenTicketDataUrl(ticket, nameText, { maxWidth: 1400, mime: 'image/png' });
    const safeName = nameText.replace(/[^a-z0-9_-]+/gi, '_').replace(/^_+|_+$/g, '') || 'Member';
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `NCU_Golden_Ticket_${safeName}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast(`Downloaded Golden Ticket for ${nameText}!`, 'success');
    return true;
  } catch (err) {
    console.error('[GoldenTicket] Download failed:', err);
    showToast(err?.message || 'Could not generate Golden Ticket download.', 'error');
    return false;
  }
}

export function resolveCurrentActorInfo(store) {
  const preview = store?.viewAsPreview || null;
  const previewMode = String(preview?.mode || '').toLowerCase();
  const isStu = previewMode === 'student'
    ? true
    : (previewMode ? false : Boolean(store?.isStudent?.()));
  const isCoa = previewMode === 'coach'
    ? true
    : (previewMode ? false : (!isStu && Boolean(store?.isCoach?.() || store?.isBranchAdmin?.())));
  const actor = isStu ? store?.getMyStudentProfile?.() : (isCoa ? store?.getMyCoachProfile?.() : null);
  return {
    isStu,
    isCoa,
    isMember: isStu || isCoa,
    actor,
    name: String(actor?.name || store?.currentUser?.name || '').trim(),
    roleLabel: isStu ? 'Student' : (isCoa ? (actor?.post || 'Coach') : (store?.currentUser?.role || 'Admin')),
    branchName: String(actor?.branchName || '').trim(),
    code: String(actor?.studentNo || actor?.code || '').trim(),
    email: String(actor?.email || store?.currentUser?.email || '').toLowerCase().trim()
  };
}

export function resolveDisplayRecipientName(ticket, store) {
  const info = resolveCurrentActorInfo(store);
  if (ticket?.recipientType === 'all') {
    return info.name || ticket?.recipientName || 'NCU GOLDEN MEMBER';
  }
  return ticket?.recipientName || info.name || 'NCU GOLDEN MEMBER';
}

export function buildGoldenTicketShopWhatsAppUrl(ticket, store) {
  const info = resolveCurrentActorInfo(store);
  const dispName = resolveDisplayRecipientName(ticket, store);
  const lines = [
    'Hello Nintavur Chess Union! 🎟️♟️',
    'I would like to claim my *NCU Golden Ticket Offer* in NCU Shopping:',
    '',
    `*Golden Ticket Code:* ${ticket?.ticketCode || 'NCU-GT-2026'}`,
    `*Offer:* ${ticket?.offerTitle || 'NCU Golden Ticket Offer'}`,
    ticket?.offerDiscount ? `*Discount / Benefit:* ${ticket.offerDiscount}` : null,
    ticket?.linkedProductName ? `*Featured Item:* ${ticket.linkedProductName}` : null,
    '',
    `*Holder Name:* ${dispName} (${info.roleLabel}${info.code ? ` · ${info.code}` : ''})`,
    info.branchName ? `*Branch:* ${info.branchName}` : null
  ].filter(Boolean);
  return `https://wa.me/${NCU_SHOP_WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
}

const GOLDEN_POPUP_CSS = `
  .ncu-gt-backdrop {
    position: fixed;
    inset: 0;
    z-index: 10260;
    background: rgba(8, 10, 16, 0.56);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    box-sizing: border-box;
    animation: ncuGtFade 0.2s ease-out;
  }
  .ncu-gt-glass-card {
    width: 100%;
    max-width: 560px;
    max-height: 90vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border-radius: 26px;
    position: relative;
    background: linear-gradient(155deg, rgba(255, 255, 255, 0.92) 0%, rgba(250, 246, 236, 0.88) 100%);
    backdrop-filter: blur(28px) saturate(190%);
    -webkit-backdrop-filter: blur(28px) saturate(190%);
    border: 1.5px solid rgba(217, 119, 6, 0.45);
    box-shadow: 0 28px 68px rgba(10, 12, 20, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.9);
    color: #0e0e10;
    font-family: var(--font-sans, 'Inter Tight Variable', system-ui, sans-serif);
    animation: ncuGtPop 0.25s cubic-bezier(0.22, 1, 0.36, 1);
  }
  html[data-theme="dark"] .ncu-gt-glass-card,
  body.dark-theme .ncu-gt-glass-card {
    background: linear-gradient(155deg, rgba(28, 26, 24, 0.92) 0%, rgba(14, 14, 18, 0.94) 100%);
    border: 1.5px solid rgba(250, 204, 21, 0.38);
    box-shadow: 0 28px 72px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.12);
    color: #f4f4f6;
  }
  .ncu-gt-pill-top {
    width: 42px;
    height: 4px;
    border-radius: 9999px;
    background: rgba(180, 83, 9, 0.45);
    margin: 10px auto 2px;
    flex-shrink: 0;
  }
  .ncu-gt-body {
    padding: 12px 18px 18px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .ncu-gt-stage-wrap {
    border-radius: 16px;
    overflow: hidden;
    border: 1px solid rgba(217, 119, 6, 0.4);
    background: #0c0e14;
    aspect-ratio: 7 / 4;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
  }
  .ncu-gt-stage-wrap img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
  }
  @keyframes ncuGtFade { from { opacity: 0; } to { opacity: 1; } }
  @keyframes ncuGtPop { from { opacity: 0; transform: translateY(14px) scale(0.96); } to { opacity: 1; transform: translateY(0) scale(1); } }
`;

function ensureGoldenPopupStyles() {
  if (typeof document === 'undefined') return;
  let el = document.getElementById('ncu-gt-popup-style');
  if (!el) {
    el = document.createElement('style');
    el.id = 'ncu-gt-popup-style';
    document.head.appendChild(el);
  }
  el.textContent = GOLDEN_POPUP_CSS;
}

function getTicketSeenKey(userEmail, ticketId) {
  const em = String(userEmail || 'member').toLowerCase().trim().replace(/[^a-z0-9@._-]/g, '');
  return `ncu_seen_gt_${em}_${String(ticketId || '')}`;
}

export function markGoldenTicketSeen(userEmail, ticket) {
  if (!ticket?.id || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(getTicketSeenKey(userEmail, ticket.id), String(ticket.updatedAt || ticket.createdAt || 'seen'));
  } catch (_) {}
}

export function isGoldenTicketUnseen(userEmail, ticket) {
  if (!ticket?.id || typeof localStorage === 'undefined') return false;
  try {
    const val = localStorage.getItem(getTicketSeenKey(userEmail, ticket.id));
    const stamp = String(ticket.updatedAt || ticket.createdAt || 'seen');
    return val !== stamp;
  } catch (_) {
    return false;
  }
}

export function openGoldenTicketPopup(ticketOrList, {
  store = null,
  switchTab = null,
  recipientNameOverride = '',
  markSeen = true,
  onClose = null
} = {}) {
  if (typeof document === 'undefined') return;
  const items = (Array.isArray(ticketOrList) ? ticketOrList : [ticketOrList]).filter(Boolean);
  if (items.length === 0) return;

  ensureGoldenPopupStyles();
  document.getElementById('ncu-golden-ticket-popup')?.remove();

  const info = resolveCurrentActorInfo(store);
  const userEmail = info.email || 'member';

  const overlay = document.createElement('div');
  overlay.id = 'ncu-golden-ticket-popup';
  overlay.className = 'ncu-gt-backdrop';

  let idx = 0;

  const closePopup = () => {
    items.forEach(t => { if (markSeen) markGoldenTicketSeen(userEmail, t); });
    document.removeEventListener('keydown', onEsc);
    overlay.remove();
    if (typeof onClose === 'function') onClose();
  };
  const onEsc = (e) => { if (e.key === 'Escape') closePopup(); };
  document.addEventListener('keydown', onEsc);

  const renderCard = () => {
    const cur = items[idx] || items[0];
    if (markSeen) markGoldenTicketSeen(userEmail, cur);
    const dispName = String(recipientNameOverride || resolveDisplayRecipientName(cur, store)).trim();
    const waUrl = buildGoldenTicketShopWhatsAppUrl(cur, store);

    overlay.innerHTML = `
      <div class="ncu-gt-glass-card" role="dialog" aria-modal="true" aria-label="${escapeHtml(cur.title || 'NCU Golden Ticket')}">
        <div class="ncu-gt-pill-top"></div>
        <div class="ncu-gt-body">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div style="display:inline-flex;align-items:center;gap:8px;">
              <span style="width:30px;height:30px;border-radius:9999px;background:linear-gradient(135deg,#f59e0b,#b45309);color:#ffffff;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
                ${Icon('ticket', { size: 15 })}
              </span>
              <div>
                <div style="font-size:11px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:#b45309;">${escapeHtml(cur.category ? `NCU Official ${cur.category}` : 'NCU Official Golden Ticket')}</div>
                <div style="font-size:13.5px;font-weight:700;line-height:1.2;">${escapeHtml(dispName)}</div>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px;">
              ${cur.ticketCode ? `<span class="ds-badge warning ds-num" style="font-size:10.5px;">${escapeHtml(cur.ticketCode)}</span>` : ''}
              ${items.length > 1 ? `<span class="ds-badge neutral ds-num" style="font-size:10.5px;">${idx + 1} / ${items.length}</span>` : ''}
            </div>
          </div>

          <div class="ncu-gt-stage-wrap">
            <img id="ncu-gt-popup-img" src="${escapeHtml(cur.templateUrl || DEFAULT_GOLDEN_TICKET_TEMPLATE)}" alt="NCU Golden Ticket" />
            <div id="ncu-gt-render-chip" style="position:absolute;bottom:8px;right:10px;padding:3px 9px;border-radius:999px;background:rgba(15,23,42,0.78);color:#fde68a;font-size:10.5px;font-weight:700;">Rendering name...</div>
          </div>

          <div style="padding:10px 12px;border-radius:14px;background:rgba(245,158,11,0.1);border:1px solid rgba(245,158,11,0.34);display:flex;flex-direction:column;gap:4px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <strong style="font-size:14px;color:var(--text-primary,#0e0e10);">${escapeHtml(cur.offerTitle || cur.title || 'NCU Golden Ticket Offer')}</strong>
              ${cur.offerDiscount ? `<span class="ds-badge success" style="font-size:11px;">${escapeHtml(cur.offerDiscount)}</span>` : ''}
            </div>
            ${cur.message ? `<p style="margin:2px 0 0;font-size:12.5px;line-height:1.45;opacity:0.86;white-space:pre-line;">${escapeHtml(cur.message)}</p>` : ''}
            ${cur.validUntil ? `<div style="font-size:11.5px;font-weight:700;opacity:0.75;">Valid until: ${escapeHtml(cur.validUntil)}</div>` : ''}
          </div>

          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <button type="button" id="ncu-gt-download-btn" class="ds-btn ds-btn-primary" style="flex:1;min-width:155px;min-height:42px;border-radius:9999px;">
              ${Icon('download', { size: 15 })}<span>Download Ticket (PNG)</span>
            </button>
            ${cur.showInShop !== false ? `
              <button type="button" id="ncu-gt-shop-btn" class="ds-btn ds-btn-secondary" style="min-height:42px;border-radius:9999px;">
                ${Icon('shopping-bag', { size: 15 })}<span>Shop Offer</span>
              </button>
            ` : ''}
            <a id="ncu-gt-wa-claim" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="ds-btn ds-btn-secondary" style="min-height:42px;border-radius:9999px;text-decoration:none;color:#15803d;border-color:rgba(22,163,74,0.4);">
              ${Icon('message-circle', { size: 15, color: '#16a34a' })}<span>Claim</span>
            </a>
            ${items.length > 1 && idx < items.length - 1 ? `
              <button type="button" id="ncu-gt-next-btn" class="ds-btn ds-btn-secondary" style="min-height:42px;border-radius:9999px;">Next →</button>
            ` : ''}
            <button type="button" id="ncu-gt-close-btn" class="ds-btn ds-btn-secondary" style="min-height:42px;border-radius:9999px;">Close</button>
          </div>
        </div>
      </div>
    `;

    // Render crisp personalized canvas image into the preview img
    renderGoldenTicketDataUrl(cur, dispName, { maxWidth: 1050, mime: 'image/png' }).then((dataUrl) => {
      const imgEl = overlay.querySelector('#ncu-gt-popup-img');
      if (imgEl && imgEl.isConnected) imgEl.src = dataUrl;
      overlay.querySelector('#ncu-gt-render-chip')?.remove();
    }).catch(() => {
      const chip = overlay.querySelector('#ncu-gt-render-chip');
      if (chip) chip.remove();
    });

    overlay.querySelector('#ncu-gt-download-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      downloadGoldenTicketPng(cur, dispName);
    });
    overlay.querySelector('#ncu-gt-shop-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      closePopup();
      if (typeof switchTab === 'function') switchTab('ncu_shopping');
      else if (typeof window !== 'undefined') window.location.hash = '#/ncu_shopping';
    });
    overlay.querySelector('#ncu-gt-next-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      idx = (idx + 1) % items.length;
      renderCard();
    });
    overlay.querySelector('#ncu-gt-close-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      closePopup();
    });
  };

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closePopup();
  });

  document.body.appendChild(overlay);
  renderCard();
}

let _gtLoginPopupSig = '';

export function maybeShowLoginGoldenTicketPopup(store, switchTab = null) {
  if (!store || typeof store.getActiveGoldenTicketsForUser !== 'function') return;
  const info = resolveCurrentActorInfo(store);
  if (!info.isMember) return;

  const active = store.getActiveGoldenTicketsForUser().filter(t => t && t.showPopup !== false);
  const unseen = active.filter(t => isGoldenTicketUnseen(info.email, t));
  if (!unseen.length) return;

  const sig = `${info.email}:${unseen.map(t => `${t.id}_${t.updatedAt || ''}`).join(',')}`;
  if (_gtLoginPopupSig === sig) return;
  _gtLoginPopupSig = sig;

  const tryOpen = (attempt = 0) => {
    if (document.getElementById('ncu-golden-ticket-popup')) return;
    const notifOpen = document.getElementById('ncu-notif-glass-popup');
    if (notifOpen && attempt < 25) {
      setTimeout(() => tryOpen(attempt + 1), 700);
      return;
    }
    openGoldenTicketPopup(unseen, { store, switchTab, markSeen: true });
  };

  setTimeout(() => tryOpen(0), 650);
}
