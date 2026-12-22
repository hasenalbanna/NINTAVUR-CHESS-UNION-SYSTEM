// ==========================================================================
// NINTAVUR CHESS UNION — NCU SHOPPING STOREFRONT (STUDENT & COACH PORTALS)
// Displays live Inventory products in clean boutique showcase cards with
// direct pre-filled WhatsApp inquiry to +94 76 112 3832 (94761123832).
// ==========================================================================
import { escapeHtml, formatCurrency, showToast } from '../utils/helpers.js';
import { Icon } from '../utils/uiSystem.js';
import {
  DEFAULT_GOLDEN_TICKET_TEMPLATE,
  renderGoldenTicketDataUrl,
  downloadGoldenTicketPng,
  openGoldenTicketPopup,
  buildGoldenTicketShopWhatsAppUrl,
  resolveDisplayRecipientName
} from '../utils/goldenTicketEngine.js';

const NCU_SHOP_WHATSAPP_NUMBER = '94761123832';
const NCU_SHOP_WHATSAPP_DISPLAY = '+94 76 112 3832';

let shopSearchQuery = '';
let shopSelectedCategory = 'ALL';
let shopGoldenOfferMinimized = false;
let shopCatalogMinimized = false;

function resolveRequesterMeta(store) {
  const user = store?.currentUser || {};
  const preview = store?.viewAsPreview || null;
  const stu = preview?.mode === 'student' || store?.isStudent?.()
    ? store?.getMyStudentProfile?.()
    : null;
  const coa = preview?.mode === 'coach' || store?.isCoach?.() || store?.isBranchAdmin?.()
    ? store?.getMyCoachProfile?.()
    : null;

  if (stu) {
    return {
      name: stu.name || user.name || 'Student',
      role: 'Student',
      code: stu.studentNo || '',
      branch: stu.branchName || '',
      phone: stu.whatsappPhone || stu.phone || ''
    };
  }
  if (coa) {
    return {
      name: coa.name || user.name || 'Coach',
      role: coa.post || 'Coach',
      code: coa.code || '',
      branch: coa.branchName || '',
      phone: coa.whatsapp || coa.phone || ''
    };
  }
  return {
    name: user.name || 'Member',
    role: user.role || 'Member',
    code: '',
    branch: '',
    phone: ''
  };
}

export function buildProductWhatsAppMessage(product, store, extraNote = '') {
  const cur = store?.settings?.currency || 'LKR';
  const req = resolveRequesterMeta(store);
  const priceVal = Number(product?.sellingPrice ?? product?.price ?? 0);
  const stockNum = Number(product?.stock) || 0;
  const stockLabel = stockNum > 0 ? `In Stock (${stockNum} available)` : 'Currently Out of Stock (Checking Restock)';

  const lines = [
    'Hello Nintavur Chess Union! ♟️',
    'I would like to inquire / order this item from *NCU Shopping*:',
    '',
    `*Product:* ${product?.name || 'Chess Product'}`,
    product?.sku ? `*SKU / Code:* ${product.sku}` : null,
    product?.category ? `*Category:* ${product.category}${product.subcategory ? ` (${product.subcategory})` : ''}` : null,
    product?.brand ? `*Brand:* ${product.brand}` : null,
    `*Price:* ${formatCurrency(priceVal, cur)}`,
    `*Availability:* ${stockLabel}`,
    product?.warranty ? `*Warranty:* ${product.warranty}` : null,
    product?.description ? `*Details:* ${product.description}` : null,
    extraNote ? `*Note:* ${extraNote}` : null,
    '',
    `*Requested By:* ${req.name} (${req.role}${req.code ? ` · ${req.code}` : ''})`,
    req.branch ? `*Branch:* ${req.branch}` : null,
    req.phone ? `*Contact:* ${req.phone}` : null
  ].filter(Boolean);

  return lines.join('\n');
}

export function buildProductWhatsAppUrl(product, store, extraNote = '') {
  const msg = buildProductWhatsAppMessage(product, store, extraNote);
  return `https://wa.me/${NCU_SHOP_WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
}

function getSafeProductImage(p, store) {
  const raw = String(p?.imageUrl || p?.image || '').trim();
  if (raw && raw !== '/assets/thumb_cctv_camera.jpg') return raw;
  const fallback = store?.getProductImage ? store.getProductImage(p) : '';
  if (fallback && fallback !== '/assets/thumb_cctv_camera.jpg') return fallback;
  return '';
}

function openProductDetailModal(product, store) {
  document.getElementById('ncu-shop-detail-modal')?.remove();
  const cur = store?.settings?.currency || 'LKR';
  const imgUrl = getSafeProductImage(product, store);
  const priceVal = Number(product?.sellingPrice ?? product?.price ?? 0);
  const stockNum = Number(product?.stock) || 0;
  const inStock = stockNum > 0;
  const previewMsg = buildProductWhatsAppMessage(product, store);

  const backdrop = document.createElement('div');
  backdrop.id = 'ncu-shop-detail-modal';
  backdrop.className = 'NCU-modal-backdrop';
  backdrop.style.cssText = 'position:fixed;inset:0;z-index:2600;background:rgba(15,23,42,0.74);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;';

  backdrop.innerHTML = `
    <div class="ds-card" role="dialog" aria-modal="true" aria-label="${escapeHtml(product.name)}" style="width:100%;max-width:600px;padding:22px;max-height:92vh;overflow-y:auto;border-radius:20px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:14px;">
        <div>
          <span class="ds-badge ${inStock ? 'success' : 'danger'}" style="font-size:10.5px;">${inStock ? `In Stock · ${stockNum} left` : 'Out of Stock'}</span>
          <h3 style="margin:6px 0 0;font-size:20px;font-weight:900;color:var(--ds-text);">${escapeHtml(product.name)}</h3>
          <p class="ds-caption" style="margin:3px 0 0;">
            ${escapeHtml(product.brand || 'NCU Official')} • ${escapeHtml(product.category || 'Chess Gear')}${product.sku ? ` • Code: ${escapeHtml(product.sku)}` : ''}
          </p>
        </div>
        <button type="button" id="ncu-shop-modal-close" class="ds-btn ds-btn-secondary ds-btn-sm">${Icon('x', { size: 15 })}</button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;align-items:center;margin-bottom:16px;">
        <div style="height:210px;border-radius:16px;background:#f8fafc;border:1px solid var(--ds-border);display:flex;align-items:center;justify-content:center;padding:16px;overflow:hidden;">
          ${imgUrl
            ? `<img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(product.name)}" style="max-width:100%;max-height:100%;object-fit:contain;" />`
            : `<div style="display:flex;flex-direction:column;align-items:center;gap:8px;color:#64748b;">
                 ${Icon('chess-knight', { size: 54, color: '#0f172a' })}
                 <span style="font-size:11px;font-weight:700;">Nintavur Chess Union Store</span>
               </div>`
          }
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <div>
            <div class="ds-caption" style="font-size:11px;">Price</div>
            <div class="ds-num" style="font-size:24px;font-weight:900;color:var(--ds-text);">${escapeHtml(formatCurrency(priceVal, cur))}</div>
          </div>
          ${product.warranty ? `
            <div style="font-size:12.5px;color:var(--ds-text-muted);">
              <strong style="color:var(--ds-text);">Warranty:</strong> ${escapeHtml(product.warranty)}
            </div>
          ` : ''}
          ${product.description ? `
            <div style="font-size:12.5px;color:var(--ds-text-muted);line-height:1.45;">
              ${escapeHtml(product.description)}
            </div>
          ` : ''}
          <div>
            <label class="ds-caption" style="display:block;font-weight:700;margin-bottom:4px;">Optional Question / Quantity Note</label>
            <input type="text" id="ncu-shop-extra-note" class="ds-input" placeholder="e.g., Need 1 set at Saturday class..." />
          </div>
        </div>
      </div>

      <div style="padding:12px;border-radius:12px;background:var(--ds-surface-2);border:1px solid var(--ds-border);margin-bottom:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
          <span class="ds-caption" style="font-weight:800;">WhatsApp Message Preview (${NCU_SHOP_WHATSAPP_DISPLAY})</span>
          <button type="button" id="ncu-shop-copy-msg" class="ds-btn ds-btn-secondary ds-btn-sm" style="font-size:11px;padding:3px 9px;min-height:24px;">Copy Text</button>
        </div>
        <pre id="ncu-shop-msg-preview" style="margin:0;white-space:pre-wrap;font-family:inherit;font-size:11.5px;color:var(--ds-text-muted);line-height:1.45;">${escapeHtml(previewMsg)}</pre>
      </div>

      <div style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;">
        <button type="button" id="ncu-shop-modal-cancel" class="ds-btn ds-btn-secondary">Close</button>
        <a id="ncu-shop-wa-send-btn" href="${escapeHtml(buildProductWhatsAppUrl(product, store))}" target="_blank" rel="noopener noreferrer" class="ds-btn ds-btn-primary" style="background:#16a34a;border-color:#16a34a;color:#fff;text-decoration:none;">
          ${Icon('message-circle', { size: 16, color: '#fff' })}<span>Ask / Order on WhatsApp</span>
        </a>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);

  const closeModal = () => {
    document.removeEventListener('keydown', onEsc);
    backdrop.remove();
  };
  const onEsc = (e) => { if (e.key === 'Escape') closeModal(); };
  document.addEventListener('keydown', onEsc);
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeModal(); });
  backdrop.querySelector('#ncu-shop-modal-close')?.addEventListener('click', closeModal);
  backdrop.querySelector('#ncu-shop-modal-cancel')?.addEventListener('click', closeModal);

  const noteInput = backdrop.querySelector('#ncu-shop-extra-note');
  const msgPre = backdrop.querySelector('#ncu-shop-msg-preview');
  const waBtn = backdrop.querySelector('#ncu-shop-wa-send-btn');

  noteInput?.addEventListener('input', () => {
    const note = noteInput.value || '';
    if (msgPre) msgPre.textContent = buildProductWhatsAppMessage(product, store, note);
    if (waBtn) waBtn.href = buildProductWhatsAppUrl(product, store, note);
  });

  backdrop.querySelector('#ncu-shop-copy-msg')?.addEventListener('click', async () => {
    const txt = buildProductWhatsAppMessage(product, store, noteInput?.value || '');
    try {
      await navigator.clipboard.writeText(txt);
      showToast('Product message copied!', 'success');
    } catch (_) {
      showToast('Select and copy the message text.', 'info');
    }
  });
}

export function renderNcuShoppingView(container, store) {
  const cur = store?.settings?.currency || 'LKR';
  const rawProducts = Array.isArray(store?.products) ? store.products : [];
  const activeProducts = rawProducts.filter(p => p && !p.deleted && !p.archived);
  const categories = Array.from(new Set(activeProducts.map(p => String(p.category || '').trim()).filter(Boolean))).sort();
  if (shopSelectedCategory !== 'ALL' && !categories.includes(shopSelectedCategory)) {
    shopSelectedCategory = 'ALL';
  }

  const q = shopSearchQuery.trim().toLowerCase();
  const filtered = activeProducts.filter(p => {
    const matchCat = shopSelectedCategory === 'ALL' || String(p.category || '').trim() === shopSelectedCategory;
    if (!matchCat) return false;
    if (!q) return true;
    return [p.name, p.sku, p.category, p.subcategory, p.brand, p.description]
      .some(v => String(v || '').toLowerCase().includes(q));
  });

  const req = resolveRequesterMeta(store);
  const preview = store?.viewAsPreview || null;
  const previewMode = String(preview?.mode || '').toLowerCase();
  const isMemberView = Boolean(previewMode === 'student' || previewMode === 'coach' || store?.isStudent?.() || store?.isCoach?.() || store?.isBranchAdmin?.());
  const isSuperAdminView = !isMemberView && Boolean(store?.isAdmin?.());
  // STRICT TARGETING: Never leak another person's or coach-only gift to students or guests!
  // getActiveGoldenTicketsForUser() strictly returns:
  //   - For Student/Coach/Preview: ONLY tickets explicitly sent to that exact user (or matching broadcast)
  //   - For Guest/Unauthenticated: ONLY explicit public 'All' broadcast offers
  //   - For Super Admin (non-preview): all active tickets for oversight
  const myTickets = (typeof store?.getActiveGoldenTicketsForUser === 'function' ? store.getActiveGoldenTicketsForUser() : [])
    .filter(t => t && t.active !== false && t.showInShop !== false);
  const featuredTicket = myTickets[0] || null;
  const featuredDispName = featuredTicket
    ? (isMemberView
        ? resolveDisplayRecipientName(featuredTicket, store)
        : (isSuperAdminView
            ? (featuredTicket.recipientName || 'Admin Preview')
            : 'NCU GOLDEN MEMBER'))
    : '';
  const linkedProductIds = new Set(
    myTickets
      .map(t => String(t?.linkedProductId || '').trim())
      .filter(Boolean)
  );
  const generalWaUrl = `https://wa.me/${NCU_SHOP_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Hello Nintavur Chess Union! ♟️\nI am ${req.name} (${req.role}${req.branch ? ` · ${req.branch}` : ''}). I would like to ask about NCU Shopping products.`
  )}`;

  container.innerHTML = `
    <style>
      .ncu-shop-root { padding: 14px 18px 56px; max-width: 1340px; margin: 0 auto; display: flex; flex-direction: column; gap: 18px; }
      .ncu-shop-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(265px, 1fr));
        gap: 18px;
        align-items: stretch;
      }
      .ncu-shop-card {
        position: relative;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        border-radius: 24px;
        padding: 18px 18px 16px;
        background: var(--surface, #ffffff);
        color: var(--text-primary, #0e0e10);
        border: 1px solid var(--border, rgba(15, 23, 42, 0.08));
        box-shadow: 0 12px 32px -12px rgba(2, 6, 23, 0.14);
        transition: transform 0.2s ease, box-shadow 0.2s ease;
        cursor: pointer;
        min-height: 360px;
        min-width: 0;
        overflow: hidden;
        box-sizing: border-box;
      }
      .ncu-shop-card h3 {
        color: var(--text-primary, #0e0e10) !important;
      }
      [data-theme="dark"] .ncu-shop-card {
        background: var(--surface, #111827);
        color: var(--text-primary, #f4f4f6);
        border-color: var(--border, rgba(148, 163, 184, 0.18));
        box-shadow: 0 16px 36px -14px rgba(0, 0, 0, 0.55);
      }
      .ncu-shop-card:hover {
        transform: translateY(-4px);
        box-shadow: 0 22px 44px -14px rgba(2, 6, 23, 0.22);
      }
      .ncu-shop-stage {
        height: 210px;
        border-radius: 18px;
        background: #f8fafc;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 8px;
        overflow: hidden;
      }
      .ncu-shop-stage img {
        width: 100%;
        height: 100%;
        max-width: 100%;
        max-height: 100%;
        object-fit: contain;
        image-rendering: -webkit-optimize-contrast;
        transition: transform 0.25s ease;
      }
      .ncu-shop-card:hover .ncu-shop-stage img {
        transform: scale(1.04);
      }
      .ncu-shop-dots {
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 6px;
        margin: 10px 0 4px;
      }
      .ncu-shop-dot {
        width: 7px;
        height: 7px;
        border-radius: 999px;
      }
      .ncu-shop-promo-card {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        border-radius: 24px;
        padding: 22px 20px 18px;
        background: var(--surface-raised);
        border: 1px solid var(--border);
        color: var(--text-primary);
        box-shadow: 0 14px 34px -10px rgba(109, 40, 217, 0.35);
        min-height: 360px;
        position: relative;
        overflow: hidden;
      }
      .ncu-shop-arrow-btn {
        width: 34px;
        height: 34px;
        border-radius: 999px;
        border: 1.5px solid var(--ds-border-strong, #cbd5e1);
        background: var(--ds-surface);
        color: var(--ds-text);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        cursor: pointer;
        text-decoration: none;
        transition: all 0.15s ease;
      }
      .ncu-shop-arrow-btn:hover {
        background: #16a34a;
        border-color: #16a34a;
        color: #ffffff;
      }
      .ncu-shop-chip {
        padding: 6px 14px;
        border-radius: 999px;
        border: 1px solid var(--ds-border);
        background: var(--ds-surface);
        color: var(--ds-text-muted);
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
      }
      .ncu-shop-chip.is-active {
        background: var(--action-bg);
        color: var(--action-text);
        border-color: var(--action-bg);
      }
      [data-theme="dark"] .ncu-shop-chip.is-active {
        background: #10b981;
        border-color: #10b981;
        color: #052e16;
      }
      .ncu-shop-card-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-top: 14px;
        padding-top: 10px;
        border-top: 1px solid var(--ds-border);
        min-width: 0;
      }
      .ncu-shop-card-acts {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-shrink: 0;
        min-width: 0;
      }
      .ncu-shop-direct-wa {
        background: #16a34a;
        color: #fff;
        border: none;
        border-radius: 999px;
        padding: 5px 10px;
        font-size: 11px;
        font-weight: 800;
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        white-space: nowrap;
        min-width: 0;
        box-sizing: border-box;
      }
      @media (max-width: 680px) {
        .ncu-shop-root { padding: 8px 8px 78px; gap: 12px; }
        .ncu-shop-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .ncu-shop-card { min-height: 255px; padding: 10px; border-radius: 16px; }
        .ncu-shop-card h3 { font-size: 13.5px !important; }
        .ncu-shop-stage { height: 120px; padding: 6px; border-radius: 12px; }
        .ncu-shop-card-foot {
          flex-direction: column;
          align-items: stretch;
          gap: 7px;
          margin-top: 10px;
          padding-top: 8px;
        }
        .ncu-shop-card-acts {
          width: 100%;
          gap: 5px;
        }
        .ncu-shop-direct-wa {
          flex: 1 1 auto;
          padding: 6px 8px;
          min-height: 32px;
          font-size: 11px;
        }
        .ncu-shop-arrow-btn {
          width: 30px;
          height: 30px;
        }
        .ncu-shop-promo-card { min-height: 240px; padding: 14px 12px; border-radius: 16px; grid-column: span 2; }
        .ncu-shop-cat-strip { flex-wrap: nowrap !important; overflow-x: auto !important; width: 100%; scrollbar-width: none; padding-bottom: 2px; }
        .ncu-shop-cat-strip::-webkit-scrollbar { display: none; }
        .ncu-shop-chip { font-size: 10.5px; padding: 4px 10px; flex-shrink: 0; }
        .ncu-shop-support-btn { width: 100%; justify-content: center; }
        .ncu-shop-search-wrap { min-width: 0 !important; width: 100% !important; max-width: 100% !important; }
      }
    </style>

    <div class="ncu-shop-root">
      ${preview ? `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:9px 14px;border-radius:12px;background:linear-gradient(90deg,rgba(16,185,129,0.16),rgba(14,165,233,0.14));border:1px solid rgba(16,185,129,0.45);color:var(--ds-text);">
          <div style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;">
            ${Icon('eye', { size: 16, color: '#10b981' })}
            <span>Admin Preview Mode (${preview.mode === 'coach' ? 'Coach' : 'Student'}: <strong>${escapeHtml(preview.name || req.name)}</strong>) — Viewing NCU Shopping</span>
          </div>
          <button type="button" id="ncu-shop-exit-preview-btn" class="ds-btn ds-btn-primary ds-btn-sm">
            ${Icon('x', { size: 14 })}<span>Exit to Admin View</span>
          </button>
        </div>
      ` : ''}
      <!-- Top Header Banner -->
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <div>
          <div style="font-size:11px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#16a34a;">Nintavur Chess Union · Official Store</div>
          <h1 style="margin:2px 0 0;font-size:24px;font-weight:900;color:var(--ds-text);">NCU Shopping</h1>
          <p class="ds-caption" style="margin:3px 0 0;">Live inventory products available to Students &amp; Coaches · Direct WhatsApp order to <strong class="ds-num">${NCU_SHOP_WHATSAPP_DISPLAY}</strong></p>
        </div>
        <a href="${escapeHtml(generalWaUrl)}" target="_blank" rel="noopener noreferrer" class="ds-btn ds-btn-primary ncu-shop-support-btn" style="background:#16a34a;border-color:#16a34a;color:#fff;text-decoration:none;">
          ${Icon('message-circle', { size: 16, color: '#fff' })}<span>WhatsApp Store Support</span>
        </a>
      </div>

      ${featuredTicket ? (() => {
        const gtWaUrl = buildGoldenTicketShopWhatsAppUrl(featuredTicket, store);
        return `
          <section class="ds-card" style="padding:16px 18px;border-radius:24px;border:1.5px solid rgba(217,119,6,0.45);background:linear-gradient(135deg, rgba(245,158,11,0.12), rgba(217,119,6,0.04));">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;${shopGoldenOfferMinimized ? '' : 'margin-bottom:14px;'}">
              <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
                <span style="width:36px;height:36px;border-radius:999px;background:linear-gradient(135deg,#f59e0b,#b45309);color:#fff;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
                  ${Icon('ticket', { size: 18 })}
                </span>
                <div style="min-width:0;">
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <span style="font-size:15px;font-weight:800;color:var(--ds-text);">${escapeHtml(featuredTicket.category ? `${featuredTicket.category} Offer` : 'Golden Ticket Special Offer')}</span>
                    ${featuredTicket.offerDiscount ? `<span class="ds-badge warning" style="font-size:10.5px;">${escapeHtml(featuredTicket.offerDiscount)}</span>` : ''}
                    ${featuredTicket.ticketCode ? `<span class="ds-badge neutral ds-num" style="font-size:10.5px;">${escapeHtml(featuredTicket.ticketCode)}</span>` : ''}
                    ${myTickets.length > 1 ? `<span class="ds-badge primary ds-num" style="font-size:10.5px;">${myTickets.length} Gifts</span>` : ''}
                    ${isSuperAdminView ? `<span class="ds-badge neutral" style="font-size:10px;">Admin Preview</span>` : ''}
                  </div>
                  <div class="ds-caption" style="margin-top:2px;">${escapeHtml(featuredTicket.offerTitle || featuredTicket.title)}</div>
                </div>
              </div>
              <button type="button" id="ncu-shop-gt-toggle" class="ds-btn ds-btn-secondary ds-btn-sm" aria-expanded="${shopGoldenOfferMinimized ? 'false' : 'true'}" style="border-radius:999px;min-height:34px;height:34px;padding:0 12px;gap:5px;">
                <span style="font-size:11.5px;font-weight:700;">${shopGoldenOfferMinimized ? 'Expand' : 'Minimize'}</span>
                <span style="display:inline-flex;transition:transform 0.18s ease;transform:rotate(${shopGoldenOfferMinimized ? '-90deg' : '0deg'});">${Icon('chevron-down', { size: 15 })}</span>
              </button>
            </div>
            ${shopGoldenOfferMinimized ? '' : `
              <div style="display:grid;grid-template-columns:minmax(220px,360px) minmax(0,1fr);gap:16px;align-items:center;" class="ncu-shop-gt-grid">
                <div style="border-radius:16px;overflow:hidden;border:1px solid rgba(217,119,6,0.45);background:#0c0e14;aspect-ratio:7/4;">
                  <img id="ncu-shop-gt-img" src="${escapeHtml(featuredTicket.templateUrl || DEFAULT_GOLDEN_TICKET_TEMPLATE)}" alt="NCU Golden Ticket Offer" style="width:100%;height:100%;object-fit:contain;display:block;" />
                </div>
                <div style="display:flex;flex-direction:column;gap:8px;min-width:0;">
                  <div style="font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#b45309;">Personalized for ${escapeHtml(featuredDispName)}</div>
                  <h2 style="margin:0;font-size:20px;font-weight:900;color:var(--ds-text);line-height:1.25;">${escapeHtml(featuredTicket.offerTitle || featuredTicket.title)}</h2>
                  ${featuredTicket.linkedProductName ? `<div style="font-size:12.5px;font-weight:700;color:var(--ds-text);">Applicable Item: <span>${escapeHtml(featuredTicket.linkedProductName)}</span></div>` : ''}
                  ${featuredTicket.message ? `<p class="ds-caption" style="margin:0;font-size:13px;line-height:1.5;">${escapeHtml(featuredTicket.message)}</p>` : ''}
                  ${featuredTicket.validUntil ? `<div class="ds-caption" style="font-weight:700;">Offer valid until: ${escapeHtml(featuredTicket.validUntil)}</div>` : ''}
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding-top:4px;">
                    <button type="button" id="ncu-shop-gt-popup-btn" class="ds-btn ds-btn-primary ds-btn-sm" style="border-radius:999px;">
                      ${Icon('eye', { size: 14 })}<span>View Ticket Popup</span>
                    </button>
                    <button type="button" id="ncu-shop-gt-dl-btn" class="ds-btn ds-btn-secondary ds-btn-sm" style="border-radius:999px;">
                      ${Icon('download', { size: 14 })}<span>Download Ticket (PNG)</span>
                    </button>
                    <a href="${escapeHtml(gtWaUrl)}" target="_blank" rel="noopener noreferrer" class="ds-btn ds-btn-secondary ds-btn-sm" style="border-radius:999px;text-decoration:none;color:#15803d;border-color:rgba(22,163,74,0.4);">
                      ${Icon('message-circle', { size: 14, color: '#16a34a' })}<span>Claim on WhatsApp</span>
                    </a>
                  </div>
                </div>
              </div>
            `}
          </section>
          <style>@media (max-width: 780px) { .ncu-shop-gt-grid { grid-template-columns: 1fr !important; } }</style>
        `;
      })() : ''}

      <!-- Search & Category Filter Row -->
      <div class="ds-card" style="padding:12px 14px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <div class="ncu-shop-search-wrap" style="position:relative;flex:1;min-width:210px;max-width:380px;">
          <span style="position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--ds-text-muted);display:flex;pointer-events:none;z-index:2;">${Icon('search', { size: 15 })}</span>
          <input type="text" id="ncu-shop-search" class="ds-input" value="${escapeHtml(shopSearchQuery)}" placeholder="Search chess boards, clocks, books, SKU..." style="padding-left:38px !important;height:36px;" />
        </div>
        <div class="ncu-shop-cat-strip" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <button type="button" class="ncu-shop-chip ${shopSelectedCategory === 'ALL' ? 'is-active' : ''}" data-shop-cat="ALL">All (${activeProducts.length})</button>
          ${categories.map(cat => `
            <button type="button" class="ncu-shop-chip ${shopSelectedCategory === cat ? 'is-active' : ''}" data-shop-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>
          `).join('')}
        </div>
        <button type="button" id="ncu-shop-cat-toggle" class="ds-btn ds-btn-secondary ds-btn-sm" aria-expanded="${shopCatalogMinimized ? 'false' : 'true'}" style="border-radius:999px;min-height:34px;height:34px;padding:0 12px;gap:5px;">
          <span style="font-size:11.5px;font-weight:700;">${shopCatalogMinimized ? 'Show Catalog' : 'Minimize Catalog'}</span>
          <span style="display:inline-flex;transition:transform 0.18s ease;transform:rotate(${shopCatalogMinimized ? '-90deg' : '0deg'});">${Icon('chevron-down', { size: 15 })}</span>
        </button>
      </div>

      ${shopCatalogMinimized ? '' : activeProducts.length === 0 ? `
        <div class="ds-card" style="padding:42px 24px;text-align:center;">
          <div class="ds-icon-chip primary" style="width:52px;height:52px;border-radius:16px;margin:0 auto 14px;">
            ${Icon('chess-knight', { size: 28 })}
          </div>
          <h3 style="margin:0;font-size:18px;font-weight:800;color:var(--ds-text);">NCU Store Catalog Is Preparing</h3>
          <p class="ds-caption" style="max-width:440px;margin:6px auto 16px;">
            No products are listed in Inventory yet. As soon as Administration adds chess sets, clocks, books, or club kits to Inventory, they will appear here automatically.
          </p>
          <a href="${escapeHtml(generalWaUrl)}" target="_blank" rel="noopener noreferrer" class="ds-btn ds-btn-primary" style="background:#16a34a;border-color:#16a34a;color:#fff;text-decoration:none;display:inline-flex;">
            ${Icon('message-circle', { size: 15, color: '#fff' })}<span>Ask NCU Store on WhatsApp (${NCU_SHOP_WHATSAPP_DISPLAY})</span>
          </a>
        </div>
      ` : filtered.length === 0 ? `
        <div class="ds-card" style="padding:36px;text-align:center;">
          <div style="font-size:15px;font-weight:700;color:var(--ds-text);">No matching products found</div>
          <p class="ds-caption" style="margin:4px 0 12px;">Try clearing the search box or choosing another category.</p>
          <button type="button" id="ncu-shop-clear-btn" class="ds-btn ds-btn-secondary ds-btn-sm">Reset Filters</button>
        </div>
      ` : `
        <!-- Boutique Product Showcase Grid -->
        <div class="ncu-shop-grid">
          ${filtered.map(prod => {
            const imgUrl = getSafeProductImage(prod, store);
            const priceVal = Number(prod.sellingPrice ?? prod.price ?? 0);
            const stockNum = Number(prod.stock) || 0;
            const inStock = stockNum > 0;
            const waUrl = buildProductWhatsAppUrl(prod, store);
            const badgeText = inStock ? `In Stock · ${stockNum} left` : 'Pre-Order / Check Stock';
            const badgeColor = inStock ? '#c2410c' : '#64748b';
            return `
              <article class="ncu-shop-card" data-prod-id="${escapeHtml(prod.id)}" tabindex="0" role="button" aria-label="View ${escapeHtml(prod.name)}">
                <div>
                  <div class="ncu-shop-stage">
                    ${imgUrl
                      ? `<img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(prod.name)}" />`
                      : `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;color:#64748b;">
                           ${Icon('chess-knight', { size: 48, color: '#0f172a' })}
                           <span style="font-size:10.5px;font-weight:700;color:#475569;">${escapeHtml(prod.category || 'NCU Gear')}</span>
                         </div>`
                    }
                  </div>
                  <div class="ncu-shop-dots" aria-hidden="true">
                    <span class="ncu-shop-dot" style="background:${inStock ? '#10b981' : '#94a3b8'};"></span>
                    <span class="ncu-shop-dot" style="background:#3b82f6;opacity:0.45;"></span>
                    <span class="ncu-shop-dot" style="background:#f59e0b;opacity:0.45;"></span>
                  </div>
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:4px;flex-wrap:wrap;">
                    <span style="font-size:10.5px;font-weight:800;color:${badgeColor};">${escapeHtml(badgeText)}</span>
                    ${linkedProductIds.has(String(prod.id)) ? `<span class="ds-badge warning" style="font-size:9.5px;">Golden Offer</span>` : ''}
                  </div>
                  <h3 style="margin:4px 0 0;font-size:16.5px;font-weight:800;color:var(--ds-text);line-height:1.25;">
                    ${escapeHtml(prod.name)}
                  </h3>
                  <div class="ds-caption" style="margin-top:3px;">
                    ${escapeHtml(prod.brand || prod.category || 'Nintavur Chess Union')}${prod.sku ? ` · ${escapeHtml(prod.sku)}` : ''}
                  </div>
                </div>

                <div class="ncu-shop-card-foot">
                  <div style="min-width:0;">
                    <div class="ds-num" style="font-size:14.5px;font-weight:800;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                      ${escapeHtml(formatCurrency(priceVal, cur))}
                    </div>
                  </div>
                  <div class="ncu-shop-card-acts">
                    <a class="ncu-shop-direct-wa ds-btn ds-btn-sm" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" title="Ask about this product on WhatsApp (+94 761123832)">
                      ${Icon('message-circle', { size: 12, color: '#fff' })}<span>WhatsApp</span>
                    </a>
                    <span class="ncu-shop-arrow-btn" aria-hidden="true">
                      ${Icon('chevron-right', { size: 15 })}
                    </span>
                  </div>
                </div>
              </article>
            `;
          }).join('')}

          <!-- Featured Store Promo Card matching Apple Store style -->
          <div class="ncu-shop-promo-card">
            <div>
              <h3 style="margin:0;font-size:21px;font-weight:900;line-height:1.2;color:#0f172a;">Equip your game with NCU Store.</h3>
              <p style="margin:8px 0 0;font-size:12.5px;font-weight:600;color:#1e1b4b;line-height:1.45;">
                Tap any item to send product details directly to <strong class="ds-num">${NCU_SHOP_WHATSAPP_DISPLAY}</strong> on WhatsApp.
              </p>
            </div>
            <div style="display:flex;align-items:flex-end;justify-content:space-between;margin-top:18px;">
              <div style="width:92px;height:92px;border-radius:20px;background:rgba(255,255,255,0.38);display:flex;align-items:center;justify-content:center;">
                ${Icon('trophy', { size: 46, color: '#1e1b4b' })}
              </div>
              <a href="${escapeHtml(generalWaUrl)}" target="_blank" rel="noopener noreferrer" title="Open WhatsApp Store Inquiry" style="width:40px;height:40px;border-radius:999px;background:#ffffff;color:#0f172a;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 6px 14px rgba(0,0,0,0.18);text-decoration:none;">
                ${Icon('arrow-up-right', { size: 18, color: '#0f172a' })}
              </a>
            </div>
          </div>
        </div>
      `}
    </div>
  `;

  container.querySelector('#ncu-shop-exit-preview-btn')?.addEventListener('click', () => {
    store.clearViewAsPreview?.();
    if (typeof window.__exitViewAsPreview === 'function') window.__exitViewAsPreview();
  });

  if (featuredTicket && !shopGoldenOfferMinimized) {
    renderGoldenTicketDataUrl(featuredTicket, featuredDispName, { maxWidth: 960, mime: 'image/png' }).then((dataUrl) => {
      const imgEl = container.querySelector('#ncu-shop-gt-img');
      if (imgEl && imgEl.isConnected) imgEl.src = dataUrl;
    }).catch(() => {});
  }
  container.querySelector('#ncu-shop-gt-toggle')?.addEventListener('click', () => {
    shopGoldenOfferMinimized = !shopGoldenOfferMinimized;
    renderNcuShoppingView(container, store);
  });
  container.querySelector('#ncu-shop-cat-toggle')?.addEventListener('click', () => {
    shopCatalogMinimized = !shopCatalogMinimized;
    renderNcuShoppingView(container, store);
  });
  container.querySelector('#ncu-shop-gt-popup-btn')?.addEventListener('click', () => {
    if (featuredTicket) {
      openGoldenTicketPopup(myTickets.length ? myTickets : [featuredTicket], {
        store,
        recipientNameOverride: myTickets.length === 1 ? featuredDispName : '',
        markSeen: false
      });
    }
  });
  container.querySelector('#ncu-shop-gt-dl-btn')?.addEventListener('click', () => {
    if (featuredTicket) downloadGoldenTicketPng(featuredTicket, featuredDispName);
  });

  container.querySelector('#ncu-shop-search')?.addEventListener('input', (e) => {
    shopSearchQuery = e.target.value || '';
    renderNcuShoppingView(container, store);
    const inp = container.querySelector('#ncu-shop-search');
    if (inp) {
      inp.focus();
      const len = inp.value.length;
      try { inp.setSelectionRange(len, len); } catch (_) {}
    }
  });

  container.querySelectorAll('[data-shop-cat]').forEach(btn => {
    btn.addEventListener('click', () => {
      shopSelectedCategory = btn.dataset.shopCat || 'ALL';
      renderNcuShoppingView(container, store);
    });
  });

  container.querySelector('#ncu-shop-clear-btn')?.addEventListener('click', () => {
    shopSearchQuery = '';
    shopSelectedCategory = 'ALL';
    renderNcuShoppingView(container, store);
  });

  // Clicking a product card opens detail preview + direct WhatsApp button; direct WhatsApp link stops propagation cleanly
  container.querySelectorAll('.ncu-shop-direct-wa').forEach(a => {
    a.addEventListener('click', (e) => {
      e.stopPropagation();
      const card = a.closest('.ncu-shop-card');
      const prod = activeProducts.find(p => String(p.id) === String(card?.dataset?.prodId || ''));
      store?.trackActivity?.('action', {
        pageId: 'ncu_shopping',
        pageLabel: 'NCU Shopping Store',
        actionName: 'SHOP_WHATSAPP_INQUIRY',
        detail: `Clicked WhatsApp inquiry for "${prod?.name || 'Product'}"`
      });
    });
  });
  container.querySelectorAll('.ncu-shop-card').forEach(card => {
    const open = () => {
      const pid = card.dataset.prodId;
      const prod = activeProducts.find(p => String(p.id) === String(pid));
      if (prod) {
        store?.trackActivity?.('action', {
          pageId: 'ncu_shopping',
          pageLabel: 'NCU Shopping Store',
          actionName: 'VIEW_PRODUCT',
          detail: `Viewed product "${prod.name}"`
        });
        openProductDetailModal(prod, store);
      }
    };
    card.addEventListener('click', open);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    });
  });
}
