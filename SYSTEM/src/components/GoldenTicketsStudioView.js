// ==========================================================================
// NINTAVUR CHESS UNION — GOLDEN TICKETS & SHOP OFFER STUDIO
// - Uses GOLDEN TICKET 2026.png (or custom uploaded ticket image)
// - Auto-fills selected Student / Coach names onto the ticket nameplate
// - Draggable {{RECIPIENT_NAME}}, {{TICKET_CODE}}, {{OFFER_TEXT}} holders
// - Sends personalized Golden Tickets as Winner Popups + NCU Shop Offers
// - Collapsible sections with Down Arrow minimize toggles
// ==========================================================================
import { escapeHtml, showToast } from '../utils/helpers.js';
import { Icon, renderEmptyState, renderPageHeader } from '../utils/uiSystem.js';
import {
  DEFAULT_GOLDEN_TICKET_TEMPLATE,
  TICKET_FONT_FAMILIES,
  createDefaultTicketHolders,
  loadTicketImage,
  renderGoldenTicketToCanvas,
  downloadGoldenTicketPng,
  openGoldenTicketPopup
} from '../utils/goldenTicketEngine.js';

export function renderGoldenTicketsStudioView(container, store, switchTab = null) {
  if (!container || !store) return;

  container.innerHTML = `
    <div style="padding:16px;max-width:1360px;margin:0 auto;display:flex;flex-direction:column;gap:16px;">
      <div class="ui-skeleton" style="height:48px;width:280px;border-radius:14px;"></div>
      <div style="display:grid;grid-template-columns:minmax(0,1.45fr) 400px;gap:16px;">
        <div class="ui-skeleton" style="height:430px;border-radius:24px;"></div>
        <div class="ui-skeleton" style="height:430px;border-radius:24px;"></div>
      </div>
    </div>
  `;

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

  let sourceMode = 'students'; // 'students' | 'coaches' | 'all_members' | 'custom'
  let branchFilter = 'ALL';
  let recipientSearch = '';
  let selectedStudentIds = new Set(getAllStudents().slice(0, 3).map(s => String(s.id)));
  let didAutoSeedStudents = selectedStudentIds.size > 0;
  let selectedCoachIds = new Set();
  let customNamesText = '';
  let previewIndex = 0;
  let broadcastAudience = 'All'; // 'All' | 'Students' | 'Coaches'

  let ticketTitle = 'NCU Golden Ticket — Winter Chess Festival 2026';
  let offerTitle = 'GOLDEN DISCOUNT — NCU New Edition Book';
  let offerDiscount = 'Special Golden Discount';
  let linkedProductId = '';
  let validUntil = '2026-12-31';
  let popupMessage = 'Congratulations! You have won the Nintavur Chess Union Golden Ticket for the NCU New Edition Book offer in NCU Shopping. Download your ticket and claim it in NCU Shop!';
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

  const render = () => {
    const branches = getBranches();
    const allStudents = getAllStudents();
    const allProducts = getAllProducts();
    if (!didAutoSeedStudents && allStudents.length > 0 && selectedStudentIds.size === 0) {
      allStudents.slice(0, 3).forEach(s => selectedStudentIds.add(String(s.id)));
      didAutoSeedStudents = true;
    }
    const queue = getRecipientQueue();
    if (previewIndex >= queue.length) previewIndex = Math.max(0, queue.length - 1);
    const currentRec = queue[previewIndex] || { name: 'STUDENT FULL NAME', code: `NCU-GT-${new Date().getFullYear()}-001`, type: 'student' };
    const activeH = holders[activeHolderKey] || holders.nameHolder;
    const issuedList = [...(Array.isArray(store.goldenTickets) ? store.goldenTickets : [])]
      .filter(Boolean)
      .sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')));
    const iq = issuedSearch.trim().toLowerCase();
    const filteredIssued = issuedList.filter(t => {
      if (!iq) return true;
      return [t.recipientName, t.ticketCode, t.offerTitle, t.branchName, t.title].some(v => String(v || '').toLowerCase().includes(iq));
    });

    const filteredStudents = getFilteredStudents();
    const filteredCoaches = getFilteredCoaches();
    const canSendToMembers = sourceMode === 'students' || sourceMode === 'coaches' || sourceMode === 'all_members';

    const headerActions = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
        <label class="ui-btn ui-btn--secondary" style="cursor:pointer;">
          ${Icon('upload', { size: 15 })}<span>Upload ticket</span>
          <input type="file" id="gt-tpl-upload" accept="image/*" style="display:none;" />
        </label>
        ${templateUrl !== DEFAULT_GOLDEN_TICKET_TEMPLATE ? `
          <button type="button" id="gt-tpl-reset" class="ui-btn ui-btn--secondary">Reset 2026 Ticket</button>
        ` : ''}
        <button type="button" id="gt-download-one" class="ui-btn ui-btn--secondary" ${queue.length === 0 ? 'disabled' : ''}>
          ${Icon('download', { size: 15 })}<span>Preview PNG</span>
        </button>
        <button type="button" id="gt-download-all" class="ui-btn ui-btn--secondary" ${queue.length === 0 ? 'disabled' : ''}>
          ${Icon('download', { size: 15 })}<span>Download all (${queue.length})</span>
        </button>
        ${canSendToMembers ? `
          <button type="button" id="gt-send-tickets" class="ui-btn ui-btn--primary" ${queue.length === 0 ? 'disabled' : ''}>
            ${Icon('send', { size: 15 })}<span>${sourceMode === 'all_members' ? `Send Broadcast (${broadcastAudience})` : `Send to ${queue.length} Selected`}</span>
          </button>
        ` : ''}
      </div>
    `;

    container.innerHTML = `
      <div style="padding:14px 18px 80px;max-width:1360px;margin:0 auto;display:flex;flex-direction:column;gap:16px;font-family:var(--font-sans);">
        ${renderPageHeader({
          title: 'Golden tickets',
          description: 'Auto-fill selected student or coach names onto the NCU Golden Ticket, publish the offer in NCU Shopping, and deliver a downloadable winner popup.',
          breadcrumbs: ['Events & Public', 'Golden Tickets Studio'],
          actionsHtml: headerActions
        })}

        <div style="display:grid;grid-template-columns:minmax(0,1.42fr) 400px;gap:16px;align-items:start;" class="gt-studio-grid">
          <!-- LEFT COLUMN: Interactive Ticket Stage + Issued Tickets -->
          <div style="display:flex;flex-direction:column;gap:16px;min-width:0;">
            <section class="ui-card" style="padding:16px 18px;">
              ${renderSectionToggle(
                'stage',
                'Interactive Golden Ticket Stage',
                'Selected student & coach names appear automatically in the nameplate. Drag text holders to reposition anytime.',
                `<span class="ds-badge warning ds-num" style="font-size:11px;">${queue.length} in preview queue</span>`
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
                    <img id="gt-stage-img" src="${escapeHtml(templateUrl)}" alt="NCU Golden Ticket Template" style="display:block;width:100%;height:auto;pointer-events:none;" />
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

            <!-- SENT GOLDEN TICKETS & OFFER TRACKER -->
            <section class="ui-card" style="padding:16px 18px;">
              ${renderSectionToggle(
                'issued',
                `Sent Golden Tickets & Shop Offers (${issuedList.length})`,
                'Students & Coaches see active tickets as a downloadable popup and inside NCU Shopping.',
                issuedList.length > 0 ? `<span class="ds-badge success ds-num" style="font-size:11px;">${issuedList.filter(t => t.active !== false).length} Active</span>` : ''
              )}
              ${!sectionOpen.issued ? '' : `
                <div style="display:flex;flex-direction:column;gap:10px;">
                  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                    <input id="gt-issued-search" type="text" class="ds-input" value="${escapeHtml(issuedSearch)}" placeholder="Search recipient name, ticket code, or offer..." style="flex:1;min-width:200px;height:36px;" />
                  </div>
                  ${filteredIssued.length === 0 ? renderEmptyState({
                    icon: 'ticket',
                    title: issuedList.length === 0 ? 'No Golden Tickets Sent Yet' : 'No Matching Tickets',
                    description: issuedList.length === 0 ? 'Select students or coaches on the right, configure the Shop offer, and click "Send to Selected".' : 'Try a different search term.'
                  }) : `
                    <div style="display:flex;flex-direction:column;gap:8px;max-height:420px;overflow-y:auto;padding-right:2px;">
                      ${filteredIssued.map(t => {
                        const isActive = t.active !== false;
                        return `
                          <div style="padding:11px 13px;border-radius:14px;background:var(--ds-surface-2);border:1px solid ${isActive ? 'rgba(217,119,6,0.35)' : 'var(--ds-border)'};display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                            <div style="min-width:0;flex:1;">
                              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                                <strong style="font-size:13.5px;color:var(--ds-text);">${escapeHtml(t.recipientName || 'NCU Member')}</strong>
                                <span class="ds-badge neutral" style="font-size:10px;">${escapeHtml(t.recipientType === 'coach' ? 'Coach' : (t.recipientType === 'all' ? `Broadcast (${t.audience || 'All'})` : 'Student'))}</span>
                                ${t.ticketCode ? `<span class="ds-badge warning ds-num" style="font-size:10px;">${escapeHtml(t.ticketCode)}</span>` : ''}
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
          </div>

          <!-- RIGHT COLUMN: Offer Config + Recipient Auto-Fill -->
          <div style="display:flex;flex-direction:column;gap:16px;min-width:0;">
            <section class="ui-card" style="padding:16px;">
              ${renderSectionToggle('offer', 'Ticket & NCU Shop Offer Setup', 'Configure the popup notice and Shop offer shown to winners.')}
              ${!sectionOpen.offer ? '' : `
                <div style="display:flex;flex-direction:column;gap:10px;">
                  <div>
                    <label class="ds-caption" style="font-weight:800;display:block;margin-bottom:4px;">Ticket Title *</label>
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
                      <span>Show downloadable Golden Ticket popup to Student / Coach</span>
                    </label>
                    <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:600;cursor:pointer;">
                      <input type="checkbox" id="gt-show-shop-cb" ${showInShop ? 'checked' : ''} />
                      <span>Feature this Golden Ticket Offer on NCU Shopping page</span>
                    </label>
                  </div>
                </div>
              `}
            </section>

            <section class="ui-card" style="padding:16px;">
              ${renderSectionToggle('recipients', 'Select Recipients (Auto-Fill)', 'Checked names appear automatically on the ticket.')}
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
                      <div class="ds-caption">Every member in the selected group sees the Golden Ticket popup automatically with their own name printed inside the nameplate!</div>
                    </div>
                  ` : `
                    <div style="display:flex;flex-direction:column;gap:8px;">
                      <label class="ds-btn ds-btn-secondary ds-btn-sm" style="cursor:pointer;justify-content:center;">
                        📄 Upload .TXT or .CSV Name List
                        <input type="file" id="gt-names-file" accept=".txt,.csv" style="display:none;" />
                      </label>
                      <textarea id="gt-custom-names" class="ds-input" rows="8" style="height:auto;padding:10px;font-size:12.5px;" placeholder="One name per line...&#10;A. Rahman&#10;M. Luqman">${escapeHtml(customNamesText)}</textarea>
                      <div class="ds-caption">Batch-download personalized PNG Golden Tickets for any custom name list.</div>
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

    // Template upload & reset
    container.querySelector('#gt-tpl-upload')?.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        templateUrl = String(r.result || DEFAULT_GOLDEN_TICKET_TEMPLATE);
        loadTicketImage(templateUrl).then(img => { templateImg = img; render(); }).catch(() => render());
      };
      r.readAsDataURL(f);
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
      showToast('Nameplate position reset to Golden Ticket center.', 'info');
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
      const safeName = String(currentRec.name || 'Golden_Ticket').replace(/[^a-z0-9_-]+/gi, '_');
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `NCU_Golden_Ticket_${safeName}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast(`Downloaded Golden Ticket for ${currentRec.name}!`, 'success');
    });

    container.querySelector('#gt-download-all')?.addEventListener('click', async () => {
      if (!queue.length) return;
      const img = await ensureImg();
      showToast(`Generating ${queue.length} Golden Ticket PNG(s)...`, 'info');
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
        a.download = `NCU_Golden_Ticket_${safeName}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        await new Promise(res => setTimeout(res, 180));
      }
      showToast(`Generated & downloaded ${queue.length} Golden Ticket(s)!`, 'success');
    });

    // Send Golden Tickets to Selected Students / Coaches & NCU Shop Offer
    container.querySelector('#gt-send-tickets')?.addEventListener('click', () => {
      if (!queue.length) return showToast('Select at least one recipient first.', 'warning');
      const linkedProd = allProducts.find(p => String(p.id) === String(linkedProductId));
      const campId = `camp-${Date.now()}`;
      const stamp = new Date().toISOString();
      const targetLabel = sourceMode === 'all_members'
        ? `broadcast Golden Ticket (${broadcastAudience})`
        : `${queue.length} selected ${sourceMode === 'coaches' ? 'coach(es)' : 'student(s)'}`;
      if (!confirm(`Send "${offerTitle || ticketTitle}" Golden Ticket to ${targetLabel}? They will see it as a downloadable popup and inside NCU Shopping.`)) return;

      const batch = queue.map((rec, i) => ({
        id: `gtkt-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
        campaignId: campId,
        recipientType: rec.type,
        recipientId: rec.type === 'all' ? '' : rec.id,
        recipientName: rec.type === 'all' ? '' : rec.name,
        recipientEmail: rec.email || '',
        branchId: rec.branchId || '',
        branchName: rec.branchName || '',
        ticketCode: rec.code,
        title: ticketTitle.trim() || 'NCU Golden Ticket',
        offerTitle: offerTitle.trim() || 'GOLDEN DISCOUNT',
        offerDiscount: offerDiscount.trim(),
        linkedProductId: linkedProd?.id || '',
        linkedProductName: linkedProd?.name || '',
        message: popupMessage.trim(),
        validUntil,
        templateUrl: templateUrl && templateUrl.length < 350000 ? templateUrl : DEFAULT_GOLDEN_TICKET_TEMPLATE,
        holders: JSON.parse(JSON.stringify(holders)),
        audience: sourceMode === 'all_members' ? broadcastAudience : (rec.type === 'coach' ? 'Coaches' : 'Students'),
        showPopup,
        showInShop,
        active: true,
        createdAt: stamp,
        updatedAt: stamp
      }));

      store.saveGoldenTicketsBatch(batch);
      showToast(`Sent ${batch.length} Golden Ticket(s)! Popup & Shop Offer are now live.`, 'success');
      render();
    });

    // Issued list actions
    container.querySelector('#gt-issued-search')?.addEventListener('input', (e) => {
      issuedSearch = e.target.value || '';
      render();
      const inp = container.querySelector('#gt-issued-search');
      if (inp) { inp.focus(); try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (_) {} }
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
        if (!confirm(`Delete Golden Ticket ${t.ticketCode} (${t.recipientName || 'Broadcast'})?`)) return;
        store.deleteGoldenTicket(t.id);
        render();
      });
    });
  };

  let lastStuLen = getAllStudents().length;
  const unsub = store.subscribe?.(() => {
    if (!container.isConnected) {
      unsub?.();
      return;
    }
    const curLen = getAllStudents().length;
    if (lastStuLen === 0 && curLen > 0) {
      lastStuLen = curLen;
      render();
    }
  });

  loadTicketImage(templateUrl).then(img => {
    templateImg = img;
    render();
  }).catch(() => render());
}
