// ==========================================================================
// NINTAVUR CHESS UNION — GIFTS, TICKETS & SHOP OFFER STUDIO
// - Multi-category Template Library (Golden Ticket, Gift Voucher, Free Class
//   Pass, Book / Gear Gift, Award / Pass, Custom Gift)
// - Built-in NCU Golden Ticket 2026 + Unlimited saved custom template cards
// - Interactive drag-and-drop canvas editor with auto-filled Student/Coach names
// - Compressed image uploads safe for Cloudflare D1 sync
// - Collapsible sections with Down Arrow minimize toggles
// ==========================================================================
import { escapeHtml, showToast } from '../utils/helpers.js';
import { Icon, renderEmptyState, renderPageHeader } from '../utils/uiSystem.js';
import {
  DEFAULT_GOLDEN_TICKET_TEMPLATE,
  TICKET_FONT_FAMILIES,
  createDefaultTicketHolders,
  normalizeTicketHolders,
  loadTicketImage,
  renderGoldenTicketToCanvas,
  downloadGoldenTicketPng,
  openGoldenTicketPopup
} from '../utils/goldenTicketEngine.js';

const BUILTIN_GOLDEN_TICKET_ID = 'tpl-golden-ticket-2026';

export const GIFT_CATEGORIES = [
  { id: 'Golden Ticket', label: 'Golden Ticket', badge: 'warning', icon: 'ticket', desc: 'VIP discounts & festival tickets' },
  { id: 'Gift Voucher', label: 'Gift Voucher', badge: 'primary', icon: 'sparkles', desc: 'Cash or percentage store vouchers' },
  { id: 'Free Class Pass', label: 'Free Class Pass', badge: 'success', icon: 'check-circle', desc: 'Complimentary coaching sessions' },
  { id: 'Book / Gear Gift', label: 'Book / Gear Gift', badge: 'neutral', icon: 'shopping-bag', desc: 'Chess books, boards & gear gifts' },
  { id: 'Award / Pass', label: 'Award / Pass', badge: 'warning', icon: 'award', desc: 'Special honours & tournament passes' },
  { id: 'Custom Gift', label: 'Custom Gift', badge: 'neutral', icon: 'star', desc: 'Any custom NCU member gift' }
];

const getCategoryMeta = (cat) =>
  GIFT_CATEGORIES.find(c => c.id.toLowerCase() === String(cat || '').trim().toLowerCase()) || GIFT_CATEGORIES[0];

const BUILTIN_GOLDEN_TICKET_TEMPLATE = {
  id: BUILTIN_GOLDEN_TICKET_ID,
  name: 'NCU Golden Ticket 2026',
  category: 'Golden Ticket',
  title: 'NCU Golden Ticket — Winter Chess Festival 2026',
  offerTitle: 'GOLDEN DISCOUNT — NCU New Edition Book',
  offerDiscount: 'Special Golden Discount',
  validUntil: '2026-12-31',
  linkedProductId: '',
  message: 'Congratulations! You have won the Nintavur Chess Union Golden Ticket for the NCU New Edition Book offer in NCU Shopping. Download your ticket and claim it in NCU Shop!',
  templateUrl: DEFAULT_GOLDEN_TICKET_TEMPLATE,
  holders: createDefaultTicketHolders(),
  showPopup: true,
  showInShop: true,
  builtIn: true
};

// Compress uploaded image safely under ~280KB so it syncs reliably to Cloudflare D1
function compressImageFileToDataUrl(file, { maxWidth = 1200, targetMaxLen = 280000 } = {}) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      if (!rawUrl.startsWith('data:image/')) {
        return reject(new Error('Please select a valid image file.'));
      }
      if (rawUrl.length <= targetMaxLen) {
        return resolve(rawUrl);
      }
      const img = new Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        try {
          const natW = img.naturalWidth || img.width || 1200;
          const natH = img.naturalHeight || img.height || 700;
          let width = Math.min(natW, maxWidth);
          let height = Math.round((natH / natW) * width);
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          const qualities = [0.82, 0.72, 0.62, 0.5, 0.4];

          let best = rawUrl;
          for (let scalePass = 0; scalePass < 3; scalePass++) {
            canvas.width = Math.max(320, Math.round(width));
            canvas.height = Math.max(200, Math.round(height));
            ctx.fillStyle = '#0c0e14';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            for (const q of qualities) {
              const out = canvas.toDataURL('image/jpeg', q);
              best = out;
              if (out.length <= targetMaxLen) return resolve(out);
            }
            width = Math.round(width * 0.78);
            height = Math.round(height * 0.78);
          }
          resolve(best);
        } catch (_) {
          resolve(rawUrl);
        }
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function renderGoldenTicketsStudioView(container, store, switchTab = null) {
  if (!container || !store) return;

  container.innerHTML = `
    <div style="padding:16px;max-width:1360px;margin:0 auto;display:flex;flex-direction:column;gap:16px;">
      <div class="ui-skeleton" style="height:48px;width:280px;border-radius:14px;"></div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:16px;">
        <div class="ui-skeleton" style="height:260px;border-radius:20px;"></div>
        <div class="ui-skeleton" style="height:260px;border-radius:20px;"></div>
        <div class="ui-skeleton" style="height:260px;border-radius:20px;"></div>
      </div>
    </div>
  `;

  // Navigation & Library State
  let viewMode = 'library'; // 'library' | 'editor'
  let activeCategoryFilter = 'ALL';
  let activeTemplateId = BUILTIN_GOLDEN_TICKET_ID;
  let activeTemplateName = BUILTIN_GOLDEN_TICKET_TEMPLATE.name;
  let giftCategory = BUILTIN_GOLDEN_TICKET_TEMPLATE.category;
  let isActiveTemplateBuiltIn = true;
  let issuedScope = 'ALL'; // 'ALL' | 'TEMPLATE'

  let templateUrl = DEFAULT_GOLDEN_TICKET_TEMPLATE;
  let templateImg = null;

  const getBranches = () => (Array.isArray(store.branches) ? store.branches.filter(Boolean) : []);
  const getAllStudents = () => (Array.isArray(store.customers) ? store.customers : [])
    .filter(s => s && s.name && !s.deleted && !s.archived)
    .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
  const getAllCoaches = () => (Array.isArray(store.coaches) ? store.coaches : [])
    .filter(c => c && c.name && !c.deleted)
    .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
  const getAllProducts = () => (Array.isArray(store.products) ? store.products : [])
    .filter(p => p && !p.deleted && !p.archived);

  const getCustomTemplates = () => {
    const raw = Array.isArray(store.settings?.giftTemplates) ? store.settings.giftTemplates : [];
    return raw.filter(t => t && t.id && t.id !== BUILTIN_GOLDEN_TICKET_ID).map(t => ({
      ...t,
      category: t.category || 'Gift Voucher',
      templateUrl: t.templateUrl || DEFAULT_GOLDEN_TICKET_TEMPLATE,
      holders: normalizeTicketHolders(t.holders),
      builtIn: false
    }));
  };

  const getAllTemplates = () => [
    {
      ...BUILTIN_GOLDEN_TICKET_TEMPLATE,
      holders: normalizeTicketHolders(BUILTIN_GOLDEN_TICKET_TEMPLATE.holders)
    },
    ...getCustomTemplates()
  ];

  const getIssuedList = () => [...(Array.isArray(store.goldenTickets) ? store.goldenTickets : [])]
    .filter(Boolean)
    .sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')));

  const getTemplateSentCount = (tplId) => getIssuedList().filter(t => {
    const tid = t.giftTemplateId || BUILTIN_GOLDEN_TICKET_ID;
    return String(tid) === String(tplId);
  }).length;

  let sourceMode = 'students'; // 'students' | 'coaches' | 'all_members' | 'custom'
  let branchFilter = 'ALL';
  let recipientSearch = '';
  // STRICT SAFETY: Never pre-select random students or carry recipients across templates!
  let selectedStudentIds = new Set();
  let selectedCoachIds = new Set();
  let customNamesText = '';
  let previewIndex = 0;
  let broadcastAudience = 'All'; // 'All' | 'Students' | 'Coaches'

  let ticketTitle = BUILTIN_GOLDEN_TICKET_TEMPLATE.title;
  let offerTitle = BUILTIN_GOLDEN_TICKET_TEMPLATE.offerTitle;
  let offerDiscount = BUILTIN_GOLDEN_TICKET_TEMPLATE.offerDiscount;
  let linkedProductId = '';
  let validUntil = BUILTIN_GOLDEN_TICKET_TEMPLATE.validUntil;
  let popupMessage = BUILTIN_GOLDEN_TICKET_TEMPLATE.message;
  let showPopup = true;
  let showInShop = true;

  const holders = createDefaultTicketHolders();
  let activeHolderKey = 'nameHolder'; // 'nameHolder' | 'codeHolder' | 'offerHolder'

  let issuedSearch = '';
  const sectionOpen = {
    stage: true,
    offer: true,
    recipients: true,
    issued: true
  };

  const applyTemplateToEditor = (tpl) => {
    if (!tpl) return;
    activeTemplateId = tpl.id || BUILTIN_GOLDEN_TICKET_ID;
    activeTemplateName = tpl.name || tpl.title || 'NCU Gift';
    giftCategory = tpl.category || 'Golden Ticket';
    isActiveTemplateBuiltIn = Boolean(tpl.builtIn) || activeTemplateId === BUILTIN_GOLDEN_TICKET_ID;
    ticketTitle = tpl.title || tpl.name || 'NCU Golden Ticket';
    offerTitle = tpl.offerTitle || tpl.name || 'Special NCU Gift';
    offerDiscount = tpl.offerDiscount !== undefined ? tpl.offerDiscount : 'Special Gift / Offer';
    validUntil = tpl.validUntil || '';
    linkedProductId = tpl.linkedProductId || '';
    popupMessage = tpl.message !== undefined ? tpl.message : '';
    showPopup = tpl.showPopup !== false;
    showInShop = tpl.showInShop !== false;
    templateUrl = tpl.templateUrl || DEFAULT_GOLDEN_TICKET_TEMPLATE;
    templateImg = null;
    const norm = normalizeTicketHolders(tpl.holders);
    Object.assign(holders.nameHolder, norm.nameHolder);
    Object.assign(holders.codeHolder, norm.codeHolder);
    Object.assign(holders.offerHolder, norm.offerHolder);
    activeHolderKey = 'nameHolder';
    issuedScope = 'TEMPLATE';
    // Reset recipient selection every time a template is opened so wrong people are never accidentally included
    selectedStudentIds = new Set();
    selectedCoachIds = new Set();
    customNamesText = '';
    recipientSearch = '';
    previewIndex = 0;
    const isCoachTpl = /coach/i.test(`${tpl.name || ''} ${tpl.title || ''}`);
    sourceMode = isCoachTpl ? 'coaches' : 'students';
  };

  const openEditorForTemplate = (tpl) => {
    applyTemplateToEditor(tpl);
    viewMode = 'editor';
    loadTicketImage(templateUrl)
      .then(img => { templateImg = img; render(); })
      .catch(() => render());
    render();
    try { container.scrollTop = 0; } catch (_) {}
  };

  const openGiftTemplateModal = (existingTpl = null, { mode = 'create' } = {}) => {
    const isEdit = mode === 'edit' && existingTpl && !existingTpl.builtIn;
    const isDup = mode === 'duplicate' && existingTpl;
    const allProducts = getAllProducts();

    const initialName = isDup
      ? `${existingTpl.name || 'Gift Template'} (Copy)`
      : (isEdit ? (existingTpl.name || '') : '');
    const initialCat = existingTpl?.category || 'Gift Voucher';
    const initialOfferTitle = existingTpl?.offerTitle || (isEdit ? existingTpl.name : '');
    const initialDisc = existingTpl?.offerDiscount || '';
    const initialValid = existingTpl?.validUntil || '2026-12-31';
    const initialProd = existingTpl?.linkedProductId || '';
    const initialMsg = existingTpl?.message || 'Congratulations! You have received a special gift from Nintavur Chess Union. Download your card and claim it in NCU Shopping!';
    let modalImgUrl = existingTpl?.templateUrl || DEFAULT_GOLDEN_TICKET_TEMPLATE;
    const initialShowPopup = existingTpl ? existingTpl.showPopup !== false : true;
    const initialShowShop = existingTpl ? existingTpl.showInShop !== false : true;

    const modalTitle = isEdit
      ? `Edit Gift Template`
      : (isDup ? 'Duplicate Gift Template' : 'Create New Gift / Ticket');

    const backdrop = document.createElement('div');
    backdrop.style.cssText = 'position:fixed;inset:0;z-index:9990;background:rgba(15,23,42,0.58);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;overflow-y:auto;';

    backdrop.innerHTML = `
      <div class="ui-card" role="dialog" aria-modal="true" style="width:100%;max-width:580px;max-height:92vh;overflow-y:auto;padding:20px 22px;border-radius:20px;background:var(--ds-surface,#fff);color:var(--ds-text,#0f172a);box-shadow:0 24px 60px rgba(0,0,0,0.28);display:flex;flex-direction:column;gap:14px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <div>
            <h2 style="margin:0;font-size:18px;font-weight:800;color:var(--ds-text);">${escapeHtml(modalTitle)}</h2>
            <p class="ds-caption" style="margin:2px 0 0;">Save this card to your library so you can customize names and share it to students or coaches anytime.</p>
          </div>
          <button type="button" id="gtm-close" class="ui-btn ui-btn--secondary ui-btn--icon" aria-label="Close modal">${Icon('x', { size: 16 })}</button>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div style="grid-column:1 / -1;">
            <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Gift / Ticket Name *</label>
            <input id="gtm-name" class="ds-input" value="${escapeHtml(initialName)}" placeholder="e.g., Free 1-Month Class Pass, Eid Voucher, Book Gift" />
          </div>
          <div>
            <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Category *</label>
            <select id="gtm-cat" class="ds-select">
              ${GIFT_CATEGORIES.map(c => `<option value="${escapeHtml(c.id)}" ${c.id === initialCat ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Valid Until</label>
            <input id="gtm-valid" type="date" class="ds-input" value="${escapeHtml(initialValid)}" />
          </div>
          <div style="grid-column:1 / -1;">
            <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Offer / Gift Headline *</label>
            <input id="gtm-offer-title" class="ds-input" value="${escapeHtml(initialOfferTitle)}" placeholder="e.g., FREE CHESS BOOK — New Member Gift" />
          </div>
          <div>
            <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Discount / Benefit Tag</label>
            <input id="gtm-disc" class="ds-input" value="${escapeHtml(initialDisc)}" placeholder="e.g., 100% Free / Rs. 1,000 OFF" />
          </div>
          <div>
            <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Linked Shop Product (Optional)</label>
            <select id="gtm-prod" class="ds-select">
              <option value="">All NCU Shop Items / General</option>
              ${allProducts.map(p => `<option value="${escapeHtml(p.id)}" ${String(initialProd) === String(p.id) ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
            </select>
          </div>
          <div style="grid-column:1 / -1;">
            <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Card Artwork / Background Image</label>
            <div style="display:flex;gap:12px;align-items:center;padding:10px;border-radius:14px;border:1px solid var(--ds-border);background:var(--ds-surface-2);flex-wrap:wrap;">
              <img id="gtm-img-preview" src="${escapeHtml(modalImgUrl)}" alt="Preview" style="width:128px;height:74px;object-fit:cover;border-radius:10px;border:1px solid var(--ds-border);background:#0c0e14;flex-shrink:0;" />
              <div style="flex:1;min-width:170px;display:flex;flex-direction:column;gap:6px;">
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <label class="ds-btn ds-btn-secondary ds-btn-sm" style="cursor:pointer;">
                    ${Icon('upload', { size: 13 })}<span>Upload Image</span>
                    <input id="gtm-img-file" type="file" accept="image/*" style="display:none;" />
                  </label>
                  <button type="button" id="gtm-img-default" class="ds-btn ds-btn-secondary ds-btn-sm">Use Default Ticket</button>
                </div>
                <span id="gtm-img-note" class="ds-caption" style="font-size:11px;">Auto-compressed for fast loading &amp; cloud sync.</span>
              </div>
            </div>
          </div>
          <div style="grid-column:1 / -1;">
            <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Winner / Recipient Popup Message</label>
            <textarea id="gtm-msg" class="ds-input" rows="3" style="height:auto;padding:8px 10px;font-size:12.5px;">${escapeHtml(initialMsg)}</textarea>
          </div>
          <div style="grid-column:1 / -1;display:flex;flex-direction:column;gap:6px;">
            <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:600;cursor:pointer;">
              <input type="checkbox" id="gtm-popup-cb" ${initialShowPopup ? 'checked' : ''} />
              <span>Show downloadable popup to Student / Coach</span>
            </label>
            <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:600;cursor:pointer;">
              <input type="checkbox" id="gtm-shop-cb" ${initialShowShop ? 'checked' : ''} />
              <span>Feature this offer inside NCU Shopping page</span>
            </label>
          </div>
        </div>

        <div style="display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap;padding-top:4px;border-top:1px solid var(--ds-border);">
          <button type="button" id="gtm-cancel" class="ui-btn ui-btn--secondary">Cancel</button>
          <button type="button" id="gtm-save-only" class="ui-btn ui-btn--secondary">${isEdit ? 'Save Changes' : 'Save Card'}</button>
          <button type="button" id="gtm-save-open" class="ui-btn ui-btn--primary">${Icon('sparkles', { size: 15 })}<span>${isEdit ? 'Save & Open Studio' : 'Save & Open Studio'}</span></button>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);
    const close = () => backdrop.remove();
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
    backdrop.querySelector('#gtm-close')?.addEventListener('click', close);
    backdrop.querySelector('#gtm-cancel')?.addEventListener('click', close);

    const previewEl = backdrop.querySelector('#gtm-img-preview');
    const noteEl = backdrop.querySelector('#gtm-img-note');
    backdrop.querySelector('#gtm-img-file')?.addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      if (noteEl) noteEl.textContent = 'Compressing image for cloud sync...';
      try {
        const compressed = await compressImageFileToDataUrl(f);
        modalImgUrl = compressed;
        if (previewEl) previewEl.src = modalImgUrl;
        const kb = Math.round((compressed.length * 0.75) / 1024);
        if (noteEl) noteEl.textContent = `Ready (${kb} KB) — synced to cloud.`;
      } catch (err) {
        if (noteEl) noteEl.textContent = err?.message || 'Could not load image.';
        showToast(err?.message || 'Could not load image.', 'warning');
      }
    });
    backdrop.querySelector('#gtm-img-default')?.addEventListener('click', () => {
      modalImgUrl = DEFAULT_GOLDEN_TICKET_TEMPLATE;
      if (previewEl) previewEl.src = modalImgUrl;
      if (noteEl) noteEl.textContent = 'Using default NCU Golden Ticket artwork.';
    });

    const doSave = (openAfter = false) => {
      const nameVal = (backdrop.querySelector('#gtm-name')?.value || '').trim();
      const catVal = backdrop.querySelector('#gtm-cat')?.value || 'Gift Voucher';
      const offerVal = (backdrop.querySelector('#gtm-offer-title')?.value || '').trim() || nameVal;
      const discVal = (backdrop.querySelector('#gtm-disc')?.value || '').trim();
      const validVal = backdrop.querySelector('#gtm-valid')?.value || '';
      const prodVal = backdrop.querySelector('#gtm-prod')?.value || '';
      const msgVal = (backdrop.querySelector('#gtm-msg')?.value || '').trim();
      const popupVal = Boolean(backdrop.querySelector('#gtm-popup-cb')?.checked);
      const shopVal = Boolean(backdrop.querySelector('#gtm-shop-cb')?.checked);

      if (!nameVal) {
        showToast('Please enter a Gift / Ticket Name.', 'warning');
        backdrop.querySelector('#gtm-name')?.focus();
        return;
      }

      const payload = {
        ...(isEdit ? { id: existingTpl.id } : {}),
        name: nameVal,
        category: catVal,
        offerTitle: offerVal,
        offerDiscount: discVal || 'Special Gift / Offer',
        validUntil: validVal,
        linkedProductId: prodVal,
        message: msgVal,
        templateUrl: modalImgUrl || DEFAULT_GOLDEN_TICKET_TEMPLATE,
        holders: existingTpl?.holders ? JSON.parse(JSON.stringify(normalizeTicketHolders(existingTpl.holders))) : createDefaultTicketHolders(),
        showPopup: popupVal,
        showInShop: shopVal
      };

      const saved = store.saveGiftTemplate(payload);
      close();
      showToast(isEdit ? `Updated "${saved.name}" card.` : `Saved "${saved.name}" to your Gifts Library!`, 'success');
      if (openAfter) {
        openEditorForTemplate({ ...saved, title: saved.name, builtIn: false });
      } else {
        render();
      }
    };

    backdrop.querySelector('#gtm-save-only')?.addEventListener('click', () => doSave(false));
    backdrop.querySelector('#gtm-save-open')?.addEventListener('click', () => doSave(true));
    setTimeout(() => backdrop.querySelector('#gtm-name')?.focus(), 40);
  };

  const renderSectionToggle = (key, title, subtitle = '', extraBadge = '') => {
    const isOpen = sectionOpen[key] !== false;
    return `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;${isOpen ? 'margin-bottom:12px;' : ''}">
        <div style="min-width:0;flex:1;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <h2 class="ui-section-title" style="margin:0;font-size:17px;">${escapeHtml(title)}</h2>
            ${extraBadge}
          </div>
          ${subtitle ? `<p class="ui-caption" style="margin:2px 0 0;font-size:12.5px;">${escapeHtml(subtitle)}</p>` : ''}
        </div>
        <button
          type="button"
          class="ds-btn ds-btn-secondary ds-btn-sm gt-section-toggle"
          data-gt-sec="${key}"
          aria-expanded="${isOpen ? 'true' : 'false'}"
          title="${isOpen ? 'Minimize section' : 'Expand section'}"
          style="min-height:34px;height:34px;padding:0 11px;border-radius:999px;gap:5px;flex-shrink:0;"
        >
          <span style="font-size:11.5px;font-weight:700;">${isOpen ? 'Minimize' : 'Expand'}</span>
          <span style="display:inline-flex;transition:transform 0.18s ease;transform:rotate(${isOpen ? '0deg' : '-90deg'});">
            ${Icon('chevron-down', { size: 15 })}
          </span>
        </button>
      </div>
    `;
  };

  const getFilteredStudents = () => {
    const q = recipientSearch.trim().toLowerCase();
    return getAllStudents().filter(s => {
      if (branchFilter !== 'ALL' && String(s.branchId || '') !== String(branchFilter)) return false;
      if (!q) return true;
      return [s.name, s.studentNo, s.branchName, s.email].some(v => String(v || '').toLowerCase().includes(q));
    });
  };

  const getFilteredCoaches = () => {
    const q = recipientSearch.trim().toLowerCase();
    return getAllCoaches().filter(c => {
      if (branchFilter !== 'ALL' && String(c.branchId || '') !== String(branchFilter)) return false;
      if (!q) return true;
      return [c.name, c.code, c.post, c.branchName, c.email].some(v => String(v || '').toLowerCase().includes(q));
    });
  };

  const getRecipientQueue = () => {
    if (sourceMode === 'students') {
      return getAllStudents()
        .filter(s => selectedStudentIds.has(String(s.id)))
        .map((s, i) => ({
          id: String(s.id),
          type: 'student',
          name: s.name,
          email: s.email || '',
          branchId: s.branchId || '',
          branchName: s.branchName || '',
          code: `NCU-GT-${new Date().getFullYear()}-${String(i + 1).padStart(3, '0')}`,
          record: s
        }));
    }
    if (sourceMode === 'coaches') {
      return getAllCoaches()
        .filter(c => selectedCoachIds.has(String(c.id)))
        .map((c, i) => ({
          id: String(c.id),
          type: 'coach',
          name: c.name,
          email: c.email || '',
          branchId: c.branchId || '',
          branchName: c.branchName || '',
          code: `NCU-GT-${new Date().getFullYear()}-C${String(i + 1).padStart(2, '0')}`,
          record: c
        }));
    }
    if (sourceMode === 'all_members') {
      return [{
        id: 'broadcast',
        type: 'all',
        name: broadcastAudience === 'Students' ? 'ALL NCU STUDENTS' : (broadcastAudience === 'Coaches' ? 'ALL NCU COACHES' : 'NCU GOLDEN MEMBER'),
        email: '',
        branchId: '',
        branchName: 'All Branches',
        code: `NCU-GT-${new Date().getFullYear()}-VIP`,
        record: null
      }];
    }
    return customNamesText
      .split(/\r?\n|,/)
      .map(s => s.trim())
      .filter(Boolean)
      .map((name, i) => ({
        id: `custom-${i}`,
        type: 'custom',
        name,
        email: '',
        branchId: '',
        branchName: '',
        code: `NCU-GT-${new Date().getFullYear()}-${String(i + 1).padStart(3, '0')}`,
        record: null
      }));
  };

  const renderIssuedSection = (allIssued, { showScopeToggle = false } = {}) => {
    const baseList = (showScopeToggle && issuedScope === 'TEMPLATE')
      ? allIssued.filter(t => String(t.giftTemplateId || BUILTIN_GOLDEN_TICKET_ID) === String(activeTemplateId))
      : allIssued;
    const iq = issuedSearch.trim().toLowerCase();
    const filteredIssued = baseList.filter(t => {
      if (!iq) return true;
      return [t.recipientName, t.ticketCode, t.offerTitle, t.branchName, t.title, t.category]
        .some(v => String(v || '').toLowerCase().includes(iq));
    });

    return `
      <section class="ui-card" style="padding:16px 18px;">
        ${renderSectionToggle(
          'issued',
          `Sent Gifts, Tickets & Shop Offers (${baseList.length})`,
          'Students & Coaches see active gifts/tickets as a downloadable popup and inside NCU Shopping.',
          baseList.length > 0 ? `<span class="ds-badge success ds-num" style="font-size:11px;">${baseList.filter(t => t.active !== false).length} Active</span>` : ''
        )}
        ${!sectionOpen.issued ? '' : `
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <input id="gt-issued-search" type="text" class="ds-input" value="${escapeHtml(issuedSearch)}" placeholder="Search recipient name, code, category, or offer..." style="flex:1;min-width:200px;height:36px;" />
              ${showScopeToggle ? `
                <div style="display:flex;gap:4px;padding:3px;border-radius:10px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                  <button type="button" class="ds-btn ds-btn-sm gt-scope-btn ${issuedScope === 'TEMPLATE' ? 'ds-btn-primary' : ''}" data-scope="TEMPLATE" style="min-height:28px;height:28px;font-size:11px;">This Card</button>
                  <button type="button" class="ds-btn ds-btn-sm gt-scope-btn ${issuedScope === 'ALL' ? 'ds-btn-primary' : ''}" data-scope="ALL" style="min-height:28px;height:28px;font-size:11px;">All (${allIssued.length})</button>
                </div>
              ` : ''}
            </div>
            ${filteredIssued.length === 0 ? renderEmptyState({
              icon: 'ticket',
              title: baseList.length === 0 ? 'No Gifts or Tickets Sent Yet' : 'No Matching Items',
              description: baseList.length === 0
                ? 'Open any template card, choose students or coaches, and click "Send to Selected".'
                : 'Try a different search term or switch filter to All.'
            }) : `
              <div style="display:flex;flex-direction:column;gap:8px;max-height:420px;overflow-y:auto;padding-right:2px;">
                ${filteredIssued.map(t => {
                  const isActive = t.active !== false;
                  const cMeta = getCategoryMeta(t.category || 'Golden Ticket');
                  return `
                    <div style="padding:11px 13px;border-radius:14px;background:var(--ds-surface-2);border:1px solid ${isActive ? 'rgba(217,119,6,0.32)' : 'var(--ds-border)'};display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                      <div style="min-width:0;flex:1;">
                        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                          <strong style="font-size:13.5px;color:var(--ds-text);">${escapeHtml(t.recipientName || 'NCU Member')}</strong>
                          <span class="ds-badge ${cMeta.badge}" style="font-size:10px;">${escapeHtml(cMeta.label)}</span>
                          <span class="ds-badge neutral" style="font-size:10px;">${escapeHtml(t.recipientType === 'coach' ? 'Coach' : (t.recipientType === 'all' ? `Broadcast (${t.audience || 'All'})` : 'Student'))}</span>
                          ${t.ticketCode ? `<span class="ds-badge neutral ds-num" style="font-size:10px;">${escapeHtml(t.ticketCode)}</span>` : ''}
                          <span class="ds-badge ${isActive ? 'success' : 'neutral'}" style="font-size:10px;">${isActive ? 'Active' : 'Paused'}</span>
                          ${t.showInShop !== false ? `<span class="ds-badge primary" style="font-size:10px;">In NCU Shop</span>` : ''}
                        </div>
                        <div class="ds-caption" style="margin-top:3px;">
                          ${escapeHtml(t.offerTitle || t.title)}${t.branchName ? ` · ${escapeHtml(t.branchName)}` : ''}${t.validUntil ? ` · Valid until ${escapeHtml(t.validUntil)}` : ''}
                        </div>
                      </div>
                      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                        <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm gt-row-preview" data-gt-id="${escapeHtml(t.id)}" title="Open Popup Preview">${Icon('eye', { size: 13 })}<span>Popup</span></button>
                        <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm gt-row-dl" data-gt-id="${escapeHtml(t.id)}" title="Download PNG">${Icon('download', { size: 13 })}<span>PNG</span></button>
                        <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm gt-row-toggle" data-gt-id="${escapeHtml(t.id)}">${isActive ? 'Pause' : 'Activate'}</button>
                        <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm gt-row-del" data-gt-id="${escapeHtml(t.id)}" style="color:var(--danger,#c02b22);">${Icon('trash', { size: 13 })}</button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </div>
        `}
      </section>
    `;
  };

  const bindIssuedHandlers = (issuedList) => {
    container.querySelector('#gt-issued-search')?.addEventListener('input', (e) => {
      issuedSearch = e.target.value || '';
      render();
      const inp = container.querySelector('#gt-issued-search');
      if (inp) { inp.focus(); try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (_) {} }
    });
    container.querySelectorAll('.gt-scope-btn[data-scope]').forEach(btn => {
      btn.addEventListener('click', () => {
        issuedScope = btn.dataset.scope || 'ALL';
        render();
      });
    });
    container.querySelectorAll('.gt-row-preview[data-gt-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = issuedList.find(x => String(x.id) === String(btn.dataset.gtId));
        if (t) openGoldenTicketPopup(t, { store, switchTab, markSeen: false });
      });
    });
    container.querySelectorAll('.gt-row-dl[data-gt-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = issuedList.find(x => String(x.id) === String(btn.dataset.gtId));
        if (t) downloadGoldenTicketPng(t);
      });
    });
    container.querySelectorAll('.gt-row-toggle[data-gt-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        store.toggleGoldenTicketActive(btn.dataset.gtId);
        render();
      });
    });
    container.querySelectorAll('.gt-row-del[data-gt-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = issuedList.find(x => String(x.id) === String(btn.dataset.gtId));
        if (!t) return;
        if (!confirm(`Delete ${t.ticketCode || 'item'} (${t.recipientName || 'Broadcast'})?`)) return;
        store.deleteGoldenTicket(t.id);
        render();
      });
    });
  };

  const renderLibraryView = () => {
    const allTemplates = getAllTemplates();
    const issuedList = getIssuedList();
    const activeSent = issuedList.filter(t => t.active !== false);
    const liveInShop = activeSent.filter(t => t.showInShop !== false);
    const usedCats = new Set(allTemplates.map(t => t.category || 'Golden Ticket'));

    const filteredTemplates = activeCategoryFilter === 'ALL'
      ? allTemplates
      : allTemplates.filter(t => String(t.category || 'Golden Ticket') === String(activeCategoryFilter));

    const headerActions = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
        <button type="button" id="gt-create-new-btn" class="ui-btn ui-btn--primary">
          ${Icon('plus', { size: 16 })}<span>Create New Gift / Ticket</span>
        </button>
      </div>
    `;

    container.innerHTML = `
      <div style="padding:14px 18px 80px;max-width:1360px;margin:0 auto;display:flex;flex-direction:column;gap:16px;font-family:var(--font-sans);">
        ${renderPageHeader({
          title: 'Gifts & tickets',
          description: 'Manage reusable templates for Golden Tickets, Gift Vouchers, Free Class Passes, Books & Gear Gifts, and Awards. Open any card to customize names and share to students or coaches.',
          breadcrumbs: ['Events & Public', 'Gifts & Tickets Library'],
          actionsHtml: headerActions
        })}

        <!-- Summary Strip -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;">
          <div class="ui-card" style="padding:13px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <div>
              <div class="ds-caption" style="font-weight:700;">Template Cards</div>
              <div class="ds-num" style="font-size:22px;font-weight:800;color:var(--ds-text);margin-top:2px;">${allTemplates.length}</div>
            </div>
            <span class="ds-icon-chip primary" style="width:36px;height:36px;border-radius:10px;">${Icon('layers', { size: 18 })}</span>
          </div>
          <div class="ui-card" style="padding:13px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <div>
              <div class="ds-caption" style="font-weight:700;">Active Sent Gifts</div>
              <div class="ds-num" style="font-size:22px;font-weight:800;color:var(--ds-text);margin-top:2px;">${activeSent.length}</div>
            </div>
            <span class="ds-icon-chip success" style="width:36px;height:36px;border-radius:10px;">${Icon('send', { size: 18 })}</span>
          </div>
          <div class="ui-card" style="padding:13px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <div>
              <div class="ds-caption" style="font-weight:700;">Live in NCU Shop</div>
              <div class="ds-num" style="font-size:22px;font-weight:800;color:var(--ds-text);margin-top:2px;">${liveInShop.length}</div>
            </div>
            <span class="ds-icon-chip warning" style="width:36px;height:36px;border-radius:10px;">${Icon('shopping-bag', { size: 18 })}</span>
          </div>
          <div class="ui-card" style="padding:13px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <div>
              <div class="ds-caption" style="font-weight:700;">Categories Used</div>
              <div class="ds-num" style="font-size:22px;font-weight:800;color:var(--ds-text);margin-top:2px;">${usedCats.size}</div>
            </div>
            <span class="ds-icon-chip neutral" style="width:36px;height:36px;border-radius:10px;">${Icon('ticket', { size: 18 })}</span>
          </div>
        </div>

        <!-- Category Filter Pills -->
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <button type="button" class="gt-cat-pill ${activeCategoryFilter === 'ALL' ? 'is-active' : ''}" data-cat="ALL">
            All <span class="gt-pill-count">${allTemplates.length}</span>
          </button>
          ${GIFT_CATEGORIES.map(c => {
            const count = allTemplates.filter(t => String(t.category || 'Golden Ticket') === c.id).length;
            return `
              <button type="button" class="gt-cat-pill ${activeCategoryFilter === c.id ? 'is-active' : ''}" data-cat="${escapeHtml(c.id)}">
                ${Icon(c.icon, { size: 13 })}
                <span>${escapeHtml(c.label)}</span>
                <span class="gt-pill-count">${count}</span>
              </button>
            `;
          }).join('')}
        </div>

        <!-- Template Cards Grid -->
        <div class="gt-library-grid">
          ${filteredTemplates.map(tpl => {
            const meta = getCategoryMeta(tpl.category);
            const sentCount = getTemplateSentCount(tpl.id);
            return `
              <article class="ui-card gt-tpl-card">
                <div class="gt-tpl-thumb" data-open-tpl="${escapeHtml(tpl.id)}" title="Click to open & send">
                  <img src="${escapeHtml(tpl.templateUrl || DEFAULT_GOLDEN_TICKET_TEMPLATE)}" alt="${escapeHtml(tpl.name)}" loading="lazy" />
                  <div class="gt-tpl-thumb-badges">
                    <span class="ds-badge ${meta.badge}" style="font-size:10px;backdrop-filter:blur(8px);">${Icon(meta.icon, { size: 11 })}<span>${escapeHtml(meta.label)}</span></span>
                    <span class="ds-badge neutral" style="font-size:10px;background:rgba(15,23,42,0.72);color:#fff;border-color:rgba(255,255,255,0.18);">${tpl.builtIn ? 'Built-in' : 'Custom'}</span>
                  </div>
                </div>
                <div style="padding:14px;display:flex;flex-direction:column;gap:8px;flex:1;">
                  <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
                    <h3 style="margin:0;font-size:15px;font-weight:800;color:var(--ds-text);line-height:1.3;">${escapeHtml(tpl.name)}</h3>
                    <span class="ds-badge ${sentCount > 0 ? 'success' : 'neutral'} ds-num" style="font-size:10px;flex-shrink:0;">${sentCount} sent</span>
                  </div>
                  <div class="ds-caption" style="font-size:12px;line-height:1.4;flex:1;">
                    ${escapeHtml(tpl.offerTitle || tpl.offerDiscount || meta.desc)}
                    ${tpl.validUntil ? `<div style="margin-top:4px;font-weight:600;">Valid until ${escapeHtml(tpl.validUntil)}</div>` : ''}
                  </div>
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding-top:8px;border-top:1px solid var(--ds-border);">
                    <button type="button" class="ui-btn ui-btn--primary gt-tpl-open" data-tpl-id="${escapeHtml(tpl.id)}" style="flex:1;min-width:118px;height:34px;font-size:12.5px;padding:0 12px;">
                      ${Icon('send', { size: 13 })}<span>Open &amp; Send</span>
                    </button>
                    <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm gt-tpl-dup" data-tpl-id="${escapeHtml(tpl.id)}" title="Duplicate template" style="height:34px;width:34px;padding:0;">
                      ${Icon('copy', { size: 14 })}
                    </button>
                    ${!tpl.builtIn ? `
                      <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm gt-tpl-edit" data-tpl-id="${escapeHtml(tpl.id)}" title="Edit template info" style="height:34px;width:34px;padding:0;">
                        ${Icon('edit', { size: 14 })}
                      </button>
                      <button type="button" class="ds-btn ds-btn-secondary ds-btn-sm gt-tpl-del" data-tpl-id="${escapeHtml(tpl.id)}" title="Delete template card (sent tickets stay safe)" style="height:34px;width:34px;padding:0;color:var(--danger,#c02b22);">
                        ${Icon('trash', { size: 14 })}
                      </button>
                    ` : ''}
                  </div>
                </div>
              </article>
            `;
          }).join('')}

          <!-- Create New Gift / Ticket Card -->
          <button type="button" id="gt-create-card-btn" class="gt-tpl-create-card">
            <span class="gt-tpl-create-icon">${Icon('plus', { size: 26 })}</span>
            <strong style="font-size:15px;color:var(--ds-text);">Create New Gift / Ticket</strong>
            <span class="ds-caption" style="max-width:220px;line-height:1.4;">Add vouchers, free class passes, books, gear gifts, or awards with your own image.</span>
          </button>
        </div>

        <!-- Issued History Below Cards Grid -->
        ${renderIssuedSection(issuedList, { showScopeToggle: false })}
      </div>
      <style>
        .gt-library-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 16px;
        }
        .gt-tpl-card {
          padding: 0 !important;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          border-radius: 18px;
          transition: transform 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease;
        }
        .gt-tpl-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 28px rgba(15, 23, 42, 0.08);
        }
        .gt-tpl-thumb {
          position: relative;
          width: 100%;
          aspect-ratio: 16 / 9;
          background: #0c0e14;
          overflow: hidden;
          cursor: pointer;
          border-bottom: 1px solid var(--ds-border);
        }
        .gt-tpl-thumb img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: transform 0.25s ease;
        }
        .gt-tpl-card:hover .gt-tpl-thumb img { transform: scale(1.03); }
        .gt-tpl-thumb-badges {
          position: absolute;
          top: 10px;
          left: 10px;
          right: 10px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 6px;
          pointer-events: none;
        }
        .gt-tpl-create-card {
          min-height: 290px;
          border-radius: 18px;
          border: 2px dashed var(--ds-border);
          background: var(--ds-surface-2);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 22px;
          text-align: center;
          cursor: pointer;
          transition: border-color 0.16s ease, background 0.16s ease, transform 0.16s ease;
        }
        .gt-tpl-create-card:hover {
          border-color: var(--ds-accent, #2563eb);
          background: rgba(37, 99, 235, 0.05);
          transform: translateY(-2px);
        }
        .gt-tpl-create-icon {
          width: 54px;
          height: 54px;
          border-radius: 16px;
          background: var(--ds-surface);
          border: 1px solid var(--ds-border);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: var(--ds-accent, #2563eb);
        }
        .gt-cat-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          height: 34px;
          padding: 0 12px;
          border-radius: 999px;
          border: 1px solid var(--ds-border);
          background: var(--ds-surface);
          color: var(--ds-text);
          font-size: 12.5px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        .gt-cat-pill:hover { border-color: var(--ds-accent, #2563eb); }
        .gt-cat-pill.is-active {
          background: var(--ds-text, #0f172a);
          color: var(--ds-surface, #fff);
          border-color: var(--ds-text, #0f172a);
        }
        .gt-pill-count {
          font-size: 10.5px;
          font-weight: 800;
          padding: 1px 6px;
          border-radius: 999px;
          background: rgba(148, 163, 184, 0.22);
        }
        .gt-cat-pill.is-active .gt-pill-count { background: rgba(255, 255, 255, 0.22); }
      </style>
    `;

    // Category filter pills
    container.querySelectorAll('.gt-cat-pill[data-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCategoryFilter = btn.dataset.cat || 'ALL';
        render();
      });
    });

    // Create new gift/ticket buttons
    container.querySelector('#gt-create-new-btn')?.addEventListener('click', () => openGiftTemplateModal(null, { mode: 'create' }));
    container.querySelector('#gt-create-card-btn')?.addEventListener('click', () => openGiftTemplateModal(null, { mode: 'create' }));

    // Open template into editor
    const openById = (id) => {
      const tpl = allTemplates.find(t => String(t.id) === String(id));
      if (tpl) openEditorForTemplate(tpl);
    };
    container.querySelectorAll('.gt-tpl-open[data-tpl-id]').forEach(btn => {
      btn.addEventListener('click', () => openById(btn.dataset.tplId));
    });
    container.querySelectorAll('.gt-tpl-thumb[data-open-tpl]').forEach(el => {
      el.addEventListener('click', () => openById(el.dataset.openTpl));
    });

    // Duplicate template
    container.querySelectorAll('.gt-tpl-dup[data-tpl-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tpl = allTemplates.find(t => String(t.id) === String(btn.dataset.tplId));
        if (tpl) openGiftTemplateModal(tpl, { mode: 'duplicate' });
      });
    });

    // Edit custom template
    container.querySelectorAll('.gt-tpl-edit[data-tpl-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tpl = allTemplates.find(t => String(t.id) === String(btn.dataset.tplId));
        if (tpl && !tpl.builtIn) openGiftTemplateModal(tpl, { mode: 'edit' });
      });
    });

    // Delete custom template (preserves already-sent tickets!)
    container.querySelectorAll('.gt-tpl-del[data-tpl-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tpl = allTemplates.find(t => String(t.id) === String(btn.dataset.tplId));
        if (!tpl || tpl.builtIn) return;
        const sentCount = getTemplateSentCount(tpl.id);
        const note = sentCount > 0 ? `\n\nNote: ${sentCount} already-sent ticket(s) will stay safe in Sent Gifts.` : '';
        if (!confirm(`Delete template card "${tpl.name}"?${note}`)) return;
        store.deleteGiftTemplate(tpl.id);
        showToast(`Deleted template "${tpl.name}".`, 'info');
        render();
      });
    });

    // Section toggles & issued list
    container.querySelectorAll('.gt-section-toggle[data-gt-sec]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.gtSec;
        if (key && key in sectionOpen) {
          sectionOpen[key] = !sectionOpen[key];
          render();
        }
      });
    });
    bindIssuedHandlers(issuedList);
  };

  const renderEditorView = () => {
    const branches = getBranches();
    const allStudents = getAllStudents();
    const allProducts = getAllProducts();
    const queue = getRecipientQueue();
    if (previewIndex >= queue.length) previewIndex = Math.max(0, queue.length - 1);
    const currentRec = queue[previewIndex] || { name: 'STUDENT FULL NAME', code: `NCU-GT-${new Date().getFullYear()}-001`, type: 'student' };
    const activeH = holders[activeHolderKey] || holders.nameHolder;
    const issuedList = getIssuedList();
    const catMeta = getCategoryMeta(giftCategory);

    const filteredStudents = getFilteredStudents();
    const filteredCoaches = getFilteredCoaches();
    const canSendToMembers = sourceMode === 'students' || sourceMode === 'coaches' || sourceMode === 'all_members';

    const primaryAction = canSendToMembers ? `
      <button type="button" id="gt-send-tickets" class="ui-btn ui-btn--primary" ${queue.length === 0 ? 'disabled' : ''}>
        ${Icon('send', { size: 15 })}<span>${sourceMode === 'all_members' ? `Send Broadcast (${broadcastAudience})` : `Send to ${queue.length} Selected`}</span>
      </button>
    ` : '';

    const editorToolbar = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 14px;border-radius:16px;background:var(--ds-surface);border:1px solid var(--ds-border);">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <button type="button" id="gt-back-library" class="ui-btn ui-btn--secondary">
            ${Icon('arrow-left', { size: 15 })}<span>All Gifts &amp; Tickets</span>
          </button>
          <button type="button" id="gt-save-template-btn" class="ui-btn ui-btn--secondary" title="${isActiveTemplateBuiltIn ? 'Save customized version as a new template card' : 'Update this template card'}">
            ${Icon('layers', { size: 15 })}<span>${isActiveTemplateBuiltIn ? 'Save as Card' : 'Update Card'}</span>
          </button>
          <span class="ds-badge ${catMeta.badge}" style="font-size:11px;">${Icon(catMeta.icon, { size: 12 })}<span>${escapeHtml(catMeta.label)}</span></span>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <label class="ui-btn ui-btn--secondary" style="cursor:pointer;">
            ${Icon('upload', { size: 15 })}<span>Upload image</span>
            <input type="file" id="gt-tpl-upload" accept="image/*" style="display:none;" />
          </label>
          ${templateUrl !== DEFAULT_GOLDEN_TICKET_TEMPLATE ? `
            <button type="button" id="gt-tpl-reset" class="ui-btn ui-btn--secondary">Reset Default</button>
          ` : ''}
          <button type="button" id="gt-download-one" class="ui-btn ui-btn--secondary" ${queue.length === 0 ? 'disabled' : ''}>
            ${Icon('download', { size: 15 })}<span>Preview PNG</span>
          </button>
          <button type="button" id="gt-download-all" class="ui-btn ui-btn--secondary" ${queue.length === 0 ? 'disabled' : ''}>
            ${Icon('download', { size: 15 })}<span>Download all (${queue.length})</span>
          </button>
        </div>
      </div>
    `;

    container.innerHTML = `
      <div style="padding:14px 18px 80px;max-width:1360px;margin:0 auto;display:flex;flex-direction:column;gap:14px;font-family:var(--font-sans);">
        ${renderPageHeader({
          title: activeTemplateName || 'Gift Studio',
          description: `${catMeta.label} template · Auto-fill selected student or coach names, drag holders to fit your artwork, publish in NCU Shopping, and deliver a downloadable popup.`,
          breadcrumbs: ['Events & Public', { label: 'Gifts & Tickets Library', dataAction: 'gt-library' }, catMeta.label],
          actionsHtml: primaryAction
        })}
        ${editorToolbar}

        <div style="display:grid;grid-template-columns:minmax(0,1.42fr) 400px;gap:16px;align-items:start;" class="gt-studio-grid">
          <!-- LEFT COLUMN: Interactive Stage + Sent History -->
          <div style="display:flex;flex-direction:column;gap:16px;min-width:0;">
            <section class="ui-card" style="padding:16px 18px;">
              ${renderSectionToggle(
                'stage',
                `Interactive ${catMeta.label} Stage`,
                'Selected student & coach names appear automatically in the nameplate. Drag text holders to reposition anytime.',
                `<span class="ds-badge ${catMeta.badge} ds-num" style="font-size:11px;">${queue.length} in preview queue</span>`
              )}
              ${!sectionOpen.stage ? '' : `
                <div style="display:flex;flex-direction:column;gap:12px;">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                      <span class="ds-badge neutral" style="font-size:11px;">Nameplate Auto-Fit Active</span>
                      <button type="button" id="gt-reset-holders" class="ds-btn ds-btn-secondary ds-btn-sm" style="min-height:30px;height:30px;font-size:11.5px;">Reset Nameplate Position</button>
                    </div>
                    <div style="display:flex;align-items:center;gap:8px;">
                      <button type="button" id="gt-prev-rec" class="ui-btn ui-btn--secondary ui-btn--icon" ${queue.length <= 1 ? 'disabled' : ''} aria-label="Previous recipient">◀</button>
                      <span style="font-size:13px;font-weight:700;color:var(--text-primary);min-width:140px;text-align:center;">
                        ${queue.length ? `${previewIndex + 1} / ${queue.length} · ${escapeHtml(currentRec.name.slice(0, 18))}` : 'Sample preview'}
                      </span>
                      <button type="button" id="gt-next-rec" class="ui-btn ui-btn--secondary ui-btn--icon" ${queue.length <= 1 ? 'disabled' : ''} aria-label="Next recipient">▶</button>
                    </div>
                  </div>

                  <!-- Live Drag Stage -->
                  <div id="gt-stage" style="position:relative;width:100%;border-radius:18px;overflow:hidden;border:1px solid var(--border);background:#0c0e14;user-select:none;touch-action:none;">
                    <img id="gt-stage-img" src="${escapeHtml(templateUrl)}" alt="${escapeHtml(activeTemplateName)}" style="display:block;width:100%;height:auto;pointer-events:none;" />
                    ${[
                      { key: 'nameHolder', holder: holders.nameHolder, text: currentRec.name, tag: '{{RECIPIENT_NAME}}' },
                      { key: 'codeHolder', holder: holders.codeHolder, text: currentRec.code, tag: '{{TICKET_CODE}}' },
                      { key: 'offerHolder', holder: holders.offerHolder, text: offerDiscount || offerTitle, tag: '{{OFFER_TAG}}' }
                    ].map(({ key, holder, text, tag }) => {
                      if (!holder.enabled) return '';
                      const disp = holder.uppercase ? String(text || tag).toUpperCase() : String(text || tag);
                      const isActive = activeHolderKey === key;
                      return `
                        <div class="gt-drag-box" data-drag-key="${key}" data-size-pct="${holder.sizePct}" style="
                          position:absolute;
                          left:${holder.xPct}%;
                          top:${holder.yPct}%;
                          transform:translate(-50%,-50%);
                          cursor:grab;
                          padding:3px 10px;
                          border-radius:8px;
                          border:2px dashed ${isActive ? '#2563eb' : 'rgba(217,119,6,0.75)'};
                          background:${isActive ? 'rgba(37,99,235,0.14)' : 'rgba(255,255,255,0.06)'};
                          font-family:${holder.font};
                          font-weight:${holder.bold ? '800' : '600'};
                          font-style:${holder.italic ? 'italic' : 'normal'};
                          color:${holder.color} !important;
                          white-space:nowrap;
                          line-height:1.15;
                        ">
                          <span style="position:absolute;top:-17px;left:50%;transform:translateX(-50%);font-family:Inter,sans-serif;font-size:9px;font-weight:800;font-style:normal;background:${isActive ? '#2563eb' : '#d97706'};color:#fff;padding:1px 6px;border-radius:999px;pointer-events:none;">${tag}</span>
                          ${escapeHtml(disp)}
                        </div>
                      `;
                    }).join('')}
                  </div>

                  <!-- Holder Style Controls -->
                  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;padding:12px;border-radius:14px;background:var(--ds-surface-2);border:1px solid var(--ds-border);">
                    <div>
                      <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Text Holder</label>
                      <select id="gt-holder-sel" class="ds-select">
                        <option value="nameHolder" ${activeHolderKey === 'nameHolder' ? 'selected' : ''}>Recipient Name</option>
                        <option value="codeHolder" ${activeHolderKey === 'codeHolder' ? 'selected' : ''}>Ticket Code</option>
                        <option value="offerHolder" ${activeHolderKey === 'offerHolder' ? 'selected' : ''}>Offer Tag</option>
                      </select>
                    </div>
                    <div>
                      <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Font Family</label>
                      <select id="gt-h-font" class="ds-select">
                        ${TICKET_FONT_FAMILIES.map(f => `<option value="${escapeHtml(f.value)}" ${activeH.font === f.value ? 'selected' : ''}>${escapeHtml(f.label)}</option>`).join('')}
                      </select>
                    </div>
                    <div>
                      <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Text Size (${Number(activeH.sizePct).toFixed(1)}%)</label>
                      <input id="gt-h-size" type="range" min="1.6" max="8.5" step="0.1" value="${activeH.sizePct}" style="width:100%;" />
                    </div>
                    <div>
                      <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Color &amp; Style</label>
                      <div style="display:flex;align-items:center;gap:6px;">
                        <input id="gt-h-color" type="color" value="${escapeHtml(activeH.color)}" style="width:34px;height:30px;border:none;border-radius:6px;cursor:pointer;" />
                        <button type="button" id="gt-h-bold" class="ds-btn ds-btn-sm ${activeH.bold ? 'ds-btn-primary' : 'ds-btn-secondary'}" style="padding:4px 8px;">B</button>
                        <button type="button" id="gt-h-upper" class="ds-btn ds-btn-sm ${activeH.uppercase ? 'ds-btn-primary' : 'ds-btn-secondary'}" style="padding:4px 8px;">AA</button>
                        ${activeHolderKey !== 'nameHolder' ? `
                          <button type="button" id="gt-h-toggle" class="ds-btn ds-btn-sm ${activeH.enabled ? 'ds-btn-primary' : 'ds-btn-secondary'}" style="padding:4px 8px;">${activeH.enabled ? 'On' : 'Off'}</button>
                        ` : ''}
                      </div>
                    </div>
                  </div>
                </div>
              `}
            </section>

            ${renderIssuedSection(issuedList, { showScopeToggle: true })}
          </div>

          <!-- RIGHT COLUMN: Offer Config + Recipient Auto-Fill -->
          <div style="display:flex;flex-direction:column;gap:16px;min-width:0;">
            <section class="ui-card" style="padding:16px;">
              ${renderSectionToggle('offer', 'Gift & NCU Shop Offer Setup', 'Configure the category, popup notice, and Shop offer shown to recipients.')}
              ${!sectionOpen.offer ? '' : `
                <div style="display:flex;flex-direction:column;gap:10px;">
                  <div>
                    <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Category</label>
                    <select id="gt-cat-sel" class="ds-select">
                      ${GIFT_CATEGORIES.map(c => `<option value="${escapeHtml(c.id)}" ${c.id === giftCategory ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}
                    </select>
                  </div>
                  <div>
                    <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Gift / Ticket Title *</label>
                    <input id="gt-title-inp" class="ds-input" value="${escapeHtml(ticketTitle)}" placeholder="e.g., NCU Golden Ticket 2026" />
                  </div>
                  <div>
                    <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Shop Offer Headline *</label>
                    <input id="gt-offer-title-inp" class="ds-input" value="${escapeHtml(offerTitle)}" placeholder="e.g., GOLDEN DISCOUNT — NCU New Edition Book" />
                  </div>
                  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                    <div>
                      <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Discount / Benefit</label>
                      <input id="gt-offer-disc-inp" class="ds-input" value="${escapeHtml(offerDiscount)}" placeholder="e.g., 25% OFF / Rs. 500" />
                    </div>
                    <div>
                      <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Valid Until</label>
                      <input id="gt-valid-inp" type="date" class="ds-input" value="${escapeHtml(validUntil)}" />
                    </div>
                  </div>
                  <div>
                    <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Link NCU Shop Product (Optional)</label>
                    <select id="gt-prod-sel" class="ds-select">
                      <option value="">All NCU Shop Items / General Offer</option>
                      ${allProducts.map(p => `<option value="${escapeHtml(p.id)}" ${String(linkedProductId) === String(p.id) ? 'selected' : ''}>${escapeHtml(p.name)} (${escapeHtml(p.category || 'Gear')})</option>`).join('')}
                    </select>
                  </div>
                  <div>
                    <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Winner Popup Message</label>
                    <textarea id="gt-msg-inp" class="ds-input" rows="3" style="height:auto;padding:8px 10px;font-size:12.5px;">${escapeHtml(popupMessage)}</textarea>
                  </div>
                  <div style="display:flex;flex-direction:column;gap:6px;padding-top:2px;">
                    <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:600;cursor:pointer;">
                      <input type="checkbox" id="gt-show-popup-cb" ${showPopup ? 'checked' : ''} />
                      <span>Show downloadable popup to Student / Coach</span>
                    </label>
                    <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:600;cursor:pointer;">
                      <input type="checkbox" id="gt-show-shop-cb" ${showInShop ? 'checked' : ''} />
                      <span>Feature this Offer on NCU Shopping page</span>
                    </label>
                  </div>
                </div>
              `}
            </section>

            <section class="ui-card" style="padding:16px;">
              ${renderSectionToggle('recipients', 'Select Recipients (Auto-Fill)', 'Checked names appear automatically on the card.')}
              ${!sectionOpen.recipients ? '' : `
                <div style="display:flex;flex-direction:column;gap:10px;">
                  <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;padding:4px;border-radius:12px;background:var(--ds-surface-2);">
                    <button type="button" class="ds-btn ds-btn-sm gt-mode-btn ${sourceMode === 'students' ? 'ds-btn-primary' : ''}" data-gt-mode="students">Students (${selectedStudentIds.size})</button>
                    <button type="button" class="ds-btn ds-btn-sm gt-mode-btn ${sourceMode === 'coaches' ? 'ds-btn-primary' : ''}" data-gt-mode="coaches">Coaches (${selectedCoachIds.size})</button>
                    <button type="button" class="ds-btn ds-btn-sm gt-mode-btn ${sourceMode === 'all_members' ? 'ds-btn-primary' : ''}" data-gt-mode="all_members">All Broadcast</button>
                    <button type="button" class="ds-btn ds-btn-sm gt-mode-btn ${sourceMode === 'custom' ? 'ds-btn-primary' : ''}" data-gt-mode="custom">Custom List</button>
                  </div>

                  ${sourceMode === 'students' || sourceMode === 'coaches' ? `
                    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                      <select id="gt-branch-sel" class="ds-select" style="flex:1;min-width:140px;">
                        <option value="ALL" ${branchFilter === 'ALL' ? 'selected' : ''}>All Branches</option>
                        ${branches.map(b => `<option value="${escapeHtml(b.id)}" ${String(branchFilter) === String(b.id) ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('')}
                      </select>
                      <button type="button" id="gt-select-all" class="ds-btn ds-btn-secondary ds-btn-sm">All</button>
                      <button type="button" id="gt-select-none" class="ds-btn ds-btn-secondary ds-btn-sm">None</button>
                    </div>
                    <input id="gt-rec-search" type="text" class="ds-input" value="${escapeHtml(recipientSearch)}" placeholder="Search ${sourceMode === 'students' ? 'student' : 'coach'} name or branch..." style="height:36px;" />
                    <div style="max-height:310px;overflow-y:auto;display:flex;flex-direction:column;gap:5px;padding-right:3px;">
                      ${sourceMode === 'students' ? (filteredStudents.map(s => {
                        const checked = selectedStudentIds.has(String(s.id));
                        return `
                          <label style="display:flex;align-items:center;gap:8px;padding:7px 9px;border-radius:10px;border:1px solid ${checked ? 'var(--ds-accent,#2563eb)' : 'var(--ds-border)'};background:${checked ? 'rgba(37,99,235,0.1)' : 'transparent'};cursor:pointer;font-size:12.5px;">
                            <input type="checkbox" class="gt-rec-cb" data-rec-type="student" value="${escapeHtml(s.id)}" ${checked ? 'checked' : ''} />
                            <div style="min-width:0;flex:1;">
                              <div style="font-weight:700;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(s.name)}</div>
                              <div class="ds-caption" style="font-size:10.5px;">${escapeHtml(s.branchName || 'Branch')}${s.studentNo ? ` · ${escapeHtml(s.studentNo)}` : ''}</div>
                            </div>
                          </label>
                        `;
                      }).join('') || '<div class="ds-caption" style="padding:14px;text-align:center;">No matching students found.</div>') : (filteredCoaches.map(c => {
                        const checked = selectedCoachIds.has(String(c.id));
                        return `
                          <label style="display:flex;align-items:center;gap:8px;padding:7px 9px;border-radius:10px;border:1px solid ${checked ? 'var(--ds-accent,#2563eb)' : 'var(--ds-border)'};background:${checked ? 'rgba(37,99,235,0.1)' : 'transparent'};cursor:pointer;font-size:12.5px;">
                            <input type="checkbox" class="gt-rec-cb" data-rec-type="coach" value="${escapeHtml(c.id)}" ${checked ? 'checked' : ''} />
                            <div style="min-width:0;flex:1;">
                              <div style="font-weight:700;color:var(--ds-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(c.name)}</div>
                              <div class="ds-caption" style="font-size:10.5px;">${escapeHtml(c.post || 'Coach')} · ${escapeHtml(c.branchName || 'Nintavur Chess Union')}</div>
                            </div>
                          </label>
                        `;
                      }).join('') || '<div class="ds-caption" style="padding:14px;text-align:center;">No matching coaches found.</div>')}
                    </div>
                  ` : sourceMode === 'all_members' ? `
                    <div style="padding:12px;border-radius:12px;background:var(--ds-surface-2);border:1px solid var(--ds-border);display:flex;flex-direction:column;gap:8px;">
                      <label class="ds-caption" style="font-weight:800;">Target Broadcast Audience</label>
                      <select id="gt-broadcast-aud" class="ds-select">
                        <option value="All" ${broadcastAudience === 'All' ? 'selected' : ''}>All Students &amp; Coaches (Personalizes automatically on login)</option>
                        <option value="Students" ${broadcastAudience === 'Students' ? 'selected' : ''}>All Students Only</option>
                        <option value="Coaches" ${broadcastAudience === 'Coaches' ? 'selected' : ''}>All Coaches Only</option>
                      </select>
                      <div class="ds-caption">Every member in the selected group sees this popup automatically with their own name printed inside the nameplate!</div>
                    </div>
                  ` : `
                    <div style="display:flex;flex-direction:column;gap:8px;">
                      <label class="ds-btn ds-btn-secondary ds-btn-sm" style="cursor:pointer;justify-content:center;">
                        📄 Upload .TXT or .CSV Name List
                        <input type="file" id="gt-names-file" accept=".txt,.csv" style="display:none;" />
                      </label>
                      <textarea id="gt-custom-names" class="ds-input" rows="8" style="height:auto;padding:10px;font-size:12.5px;" placeholder="One name per line...&#10;A. Rahman&#10;M. Luqman">${escapeHtml(customNamesText)}</textarea>
                      <div class="ds-caption">Batch-download personalized PNG cards for any custom name list.</div>
                    </div>
                  `}
                </div>
              `}
            </section>
          </div>
        </div>
      </div>
      <style>
        @media (max-width: 960px) {
          .gt-studio-grid { grid-template-columns: 1fr !important; }
        }
      </style>
    `;

    const updateOverlayFontSizes = () => {
      const stageImg = container.querySelector('#gt-stage-img');
      if (!stageImg || !stageImg.clientHeight) return;
      const h = stageImg.clientHeight;
      container.querySelectorAll('.gt-drag-box[data-size-pct]').forEach(box => {
        const pct = Number(box.dataset.sizePct) || 4.5;
        box.style.fontSize = `${Math.max(10, Math.round((pct / 100) * h))}px`;
      });
    };
    const stageImg = container.querySelector('#gt-stage-img');
    if (stageImg) {
      if (stageImg.complete) updateOverlayFontSizes();
      else stageImg.onload = updateOverlayFontSizes;
    }

    // Back to Library (button + breadcrumb) & Save/Update Template Card
    const goBackToLibrary = () => {
      viewMode = 'library';
      render();
    };
    container.querySelector('#gt-back-library')?.addEventListener('click', goBackToLibrary);
    container.querySelector('[data-bc-action="gt-library"]')?.addEventListener('click', goBackToLibrary);
    container.querySelector('#gt-save-template-btn')?.addEventListener('click', () => {
      let saveName = activeTemplateName;
      let saveId = isActiveTemplateBuiltIn ? undefined : activeTemplateId;
      if (isActiveTemplateBuiltIn) {
        const entered = prompt('Save this customized design as a new Template Card name:', `${ticketTitle || 'Custom Gift'} Card`);
        if (!entered || !entered.trim()) return;
        saveName = entered.trim();
        saveId = undefined;
      }
      const saved = store.saveGiftTemplate({
        ...(saveId ? { id: saveId } : {}),
        name: saveName,
        category: giftCategory,
        offerTitle: offerTitle.trim() || saveName,
        offerDiscount: offerDiscount.trim(),
        validUntil,
        linkedProductId,
        message: popupMessage.trim(),
        templateUrl: templateUrl && templateUrl.length < 350000 ? templateUrl : DEFAULT_GOLDEN_TICKET_TEMPLATE,
        holders: JSON.parse(JSON.stringify(holders)),
        showPopup,
        showInShop
      });
      activeTemplateId = saved.id;
      activeTemplateName = saved.name;
      isActiveTemplateBuiltIn = false;
      showToast(`Saved "${saved.name}" to your Gifts Library!`, 'success');
      render();
    });

    // Section minimize / expand buttons
    container.querySelectorAll('.gt-section-toggle[data-gt-sec]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.gtSec;
        if (key && key in sectionOpen) {
          sectionOpen[key] = !sectionOpen[key];
          render();
        }
      });
    });

    // Dragging holders
    const stageEl = container.querySelector('#gt-stage');
    container.querySelectorAll('.gt-drag-box').forEach(box => {
      box.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const key = box.dataset.dragKey;
        activeHolderKey = key;
        const holder = holders[key];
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

    // Template upload (auto-compressed for D1 sync) & reset
    container.querySelector('#gt-tpl-upload')?.addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      showToast('Optimizing image for cloud sync...', 'info');
      try {
        templateUrl = await compressImageFileToDataUrl(f);
        templateImg = await loadTicketImage(templateUrl);
        showToast('Image uploaded! Click "Save as Card" or "Update Card" to keep it in your library.', 'success');
        render();
      } catch (err) {
        showToast(err?.message || 'Could not load image.', 'warning');
      }
    });
    container.querySelector('#gt-tpl-reset')?.addEventListener('click', () => {
      templateUrl = DEFAULT_GOLDEN_TICKET_TEMPLATE;
      loadTicketImage(templateUrl).then(img => { templateImg = img; render(); }).catch(() => render());
    });
    container.querySelector('#gt-reset-holders')?.addEventListener('click', () => {
      const def = createDefaultTicketHolders();
      Object.assign(holders.nameHolder, def.nameHolder);
      Object.assign(holders.codeHolder, def.codeHolder);
      Object.assign(holders.offerHolder, def.offerHolder);
      render();
      showToast('Nameplate position reset to center.', 'info');
    });

    // Holder style controls
    container.querySelector('#gt-holder-sel')?.addEventListener('change', (e) => { activeHolderKey = e.target.value; render(); });
    container.querySelector('#gt-h-font')?.addEventListener('change', (e) => { activeH.font = e.target.value; render(); });
    container.querySelector('#gt-h-size')?.addEventListener('input', (e) => { activeH.sizePct = Number(e.target.value); updateOverlayFontSizes(); });
    container.querySelector('#gt-h-size')?.addEventListener('change', (e) => { activeH.sizePct = Number(e.target.value); render(); });
    container.querySelector('#gt-h-color')?.addEventListener('input', (e) => {
      activeH.color = e.target.value;
      const box = container.querySelector(`.gt-drag-box[data-drag-key="${activeHolderKey}"]`);
      if (box) box.style.setProperty('color', activeH.color, 'important');
    });
    container.querySelector('#gt-h-color')?.addEventListener('change', (e) => {
      activeH.color = e.target.value;
      const box = container.querySelector(`.gt-drag-box[data-drag-key="${activeHolderKey}"]`);
      if (box) box.style.setProperty('color', activeH.color, 'important');
    });
    container.querySelector('#gt-h-bold')?.addEventListener('click', () => { activeH.bold = !activeH.bold; render(); });
    container.querySelector('#gt-h-upper')?.addEventListener('click', () => { activeH.uppercase = !activeH.uppercase; render(); });
    container.querySelector('#gt-h-toggle')?.addEventListener('click', () => { activeH.enabled = !activeH.enabled; render(); });

    // Offer inputs
    container.querySelector('#gt-cat-sel')?.addEventListener('change', (e) => { giftCategory = e.target.value; render(); });
    container.querySelector('#gt-title-inp')?.addEventListener('input', (e) => { ticketTitle = e.target.value; });
    container.querySelector('#gt-offer-title-inp')?.addEventListener('input', (e) => { offerTitle = e.target.value; });
    container.querySelector('#gt-offer-disc-inp')?.addEventListener('input', (e) => { offerDiscount = e.target.value; });
    container.querySelector('#gt-valid-inp')?.addEventListener('change', (e) => { validUntil = e.target.value; });
    container.querySelector('#gt-prod-sel')?.addEventListener('change', (e) => { linkedProductId = e.target.value; });
    container.querySelector('#gt-msg-inp')?.addEventListener('input', (e) => { popupMessage = e.target.value; });
    container.querySelector('#gt-show-popup-cb')?.addEventListener('change', (e) => { showPopup = e.target.checked; });
    container.querySelector('#gt-show-shop-cb')?.addEventListener('change', (e) => { showInShop = e.target.checked; });

    // Recipient selection
    container.querySelectorAll('.gt-mode-btn[data-gt-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        sourceMode = btn.dataset.gtMode || 'students';
        previewIndex = 0;
        render();
      });
    });
    container.querySelector('#gt-branch-sel')?.addEventListener('change', (e) => { branchFilter = e.target.value; render(); });
    container.querySelector('#gt-rec-search')?.addEventListener('input', (e) => {
      recipientSearch = e.target.value || '';
      render();
      const inp = container.querySelector('#gt-rec-search');
      if (inp) { inp.focus(); try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (_) {} }
    });
    container.querySelector('#gt-select-all')?.addEventListener('click', () => {
      if (sourceMode === 'coaches') filteredCoaches.forEach(c => selectedCoachIds.add(String(c.id)));
      else filteredStudents.forEach(s => selectedStudentIds.add(String(s.id)));
      render();
    });
    container.querySelector('#gt-select-none')?.addEventListener('click', () => {
      if (sourceMode === 'coaches') filteredCoaches.forEach(c => selectedCoachIds.delete(String(c.id)));
      else filteredStudents.forEach(s => selectedStudentIds.delete(String(s.id)));
      render();
    });
    container.querySelectorAll('.gt-rec-cb').forEach(cb => {
      cb.addEventListener('change', () => {
        const set = cb.dataset.recType === 'coach' ? selectedCoachIds : selectedStudentIds;
        if (cb.checked) set.add(cb.value);
        else set.delete(cb.value);
        render();
      });
    });
    container.querySelector('#gt-broadcast-aud')?.addEventListener('change', (e) => {
      broadcastAudience = e.target.value || 'All';
      render();
    });
    container.querySelector('#gt-custom-names')?.addEventListener('input', (e) => { customNamesText = e.target.value; });
    container.querySelector('#gt-custom-names')?.addEventListener('change', () => render());
    container.querySelector('#gt-names-file')?.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        customNamesText = String(r.result || '').replace(/^name\s*$/im, '').trim();
        previewIndex = 0;
        render();
        showToast(`Loaded ${getRecipientQueue().length} names!`, 'success');
      };
      r.readAsText(f);
    });

    // Prev / Next preview
    container.querySelector('#gt-prev-rec')?.addEventListener('click', () => {
      if (!queue.length) return;
      previewIndex = (previewIndex - 1 + queue.length) % queue.length;
      render();
    });
    container.querySelector('#gt-next-rec')?.addEventListener('click', () => {
      if (!queue.length) return;
      previewIndex = (previewIndex + 1) % queue.length;
      render();
    });

    // Download Preview PNG & Batch Download
    const ensureImg = async () => templateImg || (templateImg = await loadTicketImage(templateUrl));
    container.querySelector('#gt-download-one')?.addEventListener('click', async () => {
      const img = await ensureImg();
      const canvas = renderGoldenTicketToCanvas(img, {
        recipientName: currentRec.name,
        ticketCode: currentRec.code,
        offerText: offerDiscount || offerTitle,
        holders
      });
      const safeName = String(currentRec.name || 'Gift_Card').replace(/[^a-z0-9_-]+/gi, '_');
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `NCU_${giftCategory.replace(/[^a-z0-9]+/gi, '_')}_${safeName}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast(`Downloaded ${giftCategory} for ${currentRec.name}!`, 'success');
    });

    container.querySelector('#gt-download-all')?.addEventListener('click', async () => {
      if (!queue.length) return;
      const img = await ensureImg();
      showToast(`Generating ${queue.length} ${giftCategory} PNG(s)...`, 'info');
      for (let i = 0; i < queue.length; i++) {
        const rec = queue[i];
        const canvas = renderGoldenTicketToCanvas(img, {
          recipientName: rec.name,
          ticketCode: rec.code,
          offerText: offerDiscount || offerTitle,
          holders
        });
        const safeName = String(rec.name || `Member_${i + 1}`).replace(/[^a-z0-9_-]+/gi, '_');
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = `NCU_${giftCategory.replace(/[^a-z0-9]+/gi, '_')}_${safeName}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        await new Promise(res => setTimeout(res, 180));
      }
      showToast(`Generated & downloaded ${queue.length} ${giftCategory}(s)!`, 'success');
    });

    // Send Batch
    container.querySelector('#gt-send-tickets')?.addEventListener('click', () => {
      if (!queue.length) return showToast('Select at least one recipient first.', 'warning');
      const linkedProd = allProducts.find(p => String(p.id) === String(linkedProductId));
      const campId = `camp-${Date.now()}`;
      const stamp = new Date().toISOString();
      const targetLabel = sourceMode === 'all_members'
        ? `broadcast (${broadcastAudience})`
        : `${queue.length} selected ${sourceMode === 'coaches' ? 'coach(es)' : 'student(s)'}`;
      const previewNames = sourceMode === 'all_members'
        ? `All ${broadcastAudience}`
        : (() => {
            const shown = queue.slice(0, 8).map(r => `• ${r.name}`).join('\n');
            const more = queue.length > 8 ? `\n...and ${queue.length - 8} more` : '';
            return `${shown}${more}`;
          })();
      if (!confirm(
        `CONFIRM SEND GIFT / TICKET\n\n` +
        `Card: ${activeTemplateName}\n` +
        `Category: ${giftCategory}\n` +
        `Offer: ${offerTitle || ticketTitle}\n` +
        `To: ${targetLabel}\n\n` +
        `Recipients:\n${previewNames}\n\n` +
        `ONLY these exact selected recipients will receive this gift. Send now?`
      )) return;

      const safeTplUrl = templateUrl && templateUrl.length < 350000 ? templateUrl : DEFAULT_GOLDEN_TICKET_TEMPLATE;
      if (templateUrl && templateUrl.length >= 350000) {
        showToast('Custom image is too large for cloud sync — using default ticket artwork.', 'warning');
      }

      const batch = queue.map((rec, i) => ({
        id: `gtkt-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
        campaignId: campId,
        giftTemplateId: activeTemplateId,
        category: giftCategory,
        recipientType: rec.type,
        recipientId: rec.type === 'all' ? '' : rec.id,
        recipientName: rec.type === 'all' ? '' : rec.name,
        recipientEmail: rec.email || '',
        branchId: rec.branchId || '',
        branchName: rec.branchName || '',
        ticketCode: rec.code,
        title: ticketTitle.trim() || activeTemplateName || 'NCU Golden Ticket',
        offerTitle: offerTitle.trim() || 'GOLDEN DISCOUNT',
        offerDiscount: offerDiscount.trim(),
        linkedProductId: linkedProd?.id || '',
        linkedProductName: linkedProd?.name || '',
        message: popupMessage.trim(),
        validUntil,
        templateUrl: safeTplUrl,
        holders: JSON.parse(JSON.stringify(holders)),
        audience: sourceMode === 'all_members' ? broadcastAudience : (rec.type === 'coach' ? 'Coaches' : 'Students'),
        showPopup,
        showInShop,
        active: true,
        createdAt: stamp,
        updatedAt: stamp
      }));

      store.saveGoldenTicketsBatch(batch);
      showToast(`Sent ${batch.length} ${giftCategory}(s)! Popup & Shop Offer are now live.`, 'success');
      render();
    });

    bindIssuedHandlers(issuedList);
  };

  const render = () => {
    if (viewMode === 'editor') renderEditorView();
    else renderLibraryView();
  };

  let lastStuLen = getAllStudents().length;
  let lastTplLen = getCustomTemplates().length;
  const unsub = store.subscribe?.(() => {
    if (!container.isConnected) {
      unsub?.();
      return;
    }
    const curLen = getAllStudents().length;
    const curTplLen = getCustomTemplates().length;
    if ((lastStuLen === 0 && curLen > 0) || (lastTplLen !== curTplLen && viewMode === 'library')) {
      lastStuLen = curLen;
      lastTplLen = curTplLen;
      render();
    }
  });

  // Render library immediately and warm default ticket image in background
  render();
  loadTicketImage(DEFAULT_GOLDEN_TICKET_TEMPLATE).then(img => {
    if (!templateImg && templateUrl === DEFAULT_GOLDEN_TICKET_TEMPLATE) templateImg = img;
  }).catch(() => {});
}
